import { WebSocket } from 'ws';
import { db } from './db.js';
import { multiDb } from './multiDb.js';
import { config } from './config.js';
import { LdiMachine, WsPayload } from './types.js';



interface ExtWebSocket extends WebSocket {
  isAlive?: boolean;
}

export class Broadcaster {
  private clients: Set<ExtWebSocket> = new Set();
  private intervalTimer: NodeJS.Timeout | null = null;
  private pingIntervalTimer: NodeJS.Timeout | null = null;
  private isPolling = false;
  private lastSnapshot: LdiMachine[] = [];

  public start() {
    if (this.intervalTimer) return;
    console.log(`[floorplan.broadcaster] Starting multi-db telemetry broadcaster loop (${config.BROADCAST_INTERVAL_MS}ms interval)...`);
    
    this.pollAndBroadcast();

    this.intervalTimer = setInterval(() => {
      this.pollAndBroadcast();
    }, config.BROADCAST_INTERVAL_MS);

    // Heartbeat: 30-second RFC 6455 Ping/Pong to purge dead/zombie client connections
    this.pingIntervalTimer = setInterval(() => {
      for (const client of this.clients) {
        if (client.isAlive === false) {
          console.log('[floorplan.broadcaster] Pruning dead WebSocket client (heartbeat missed).');
          client.terminate();
          this.clients.delete(client);
          continue;
        }
        client.isAlive = false;
        client.ping();
      }
    }, 30000);
  }

  public stop() {
    if (this.intervalTimer) {
      clearInterval(this.intervalTimer);
      this.intervalTimer = null;
    }
    if (this.pingIntervalTimer) {
      clearInterval(this.pingIntervalTimer);
      this.pingIntervalTimer = null;
    }
    console.log('[floorplan.broadcaster] Telemetry broadcaster loop stopped.');
  }

  public addClient(ws: WebSocket) {
    const extWs = ws as ExtWebSocket;
    extWs.isAlive = true;
    this.clients.add(extWs);
    console.log(`[floorplan.broadcaster] WebSocket client connected. Active clients: ${this.clients.size}`);

    extWs.on('pong', () => {
      extWs.isAlive = true;
    });

    if (this.lastSnapshot.length > 0) {
      const payload = this.buildPayload(this.lastSnapshot);
      try {
        extWs.send(JSON.stringify(payload));
      } catch (err: any) {
        console.warn('[floorplan.broadcaster] Failed to send initial snapshot to new client:', err.message);
      }
    }

    extWs.on('close', () => {
      this.clients.delete(extWs);
      console.log(`[floorplan.broadcaster] WebSocket client disconnected. Remaining clients: ${this.clients.size}`);
    });

    extWs.on('error', (err) => {
      console.warn('[floorplan.broadcaster] WebSocket client error:', err.message);
      this.clients.delete(extWs);
    });
  }

  public getClientCount(): number {
    return this.clients.size;
  }

  public getLastSnapshot(): LdiMachine[] {
    return this.lastSnapshot;
  }

  private async queryWithTimeout<T>(promise: Promise<T>, timeoutMs: number, label: string): Promise<T> {
    let timer: NodeJS.Timeout;
    const timeoutPromise = new Promise<never>((_, reject) => {
      timer = setTimeout(() => reject(new Error(`Query timed out after ${timeoutMs}ms (${label})`)), timeoutMs);
    });
    try {
      return await Promise.race([promise, timeoutPromise]);
    } finally {
      clearTimeout(timer!);
    }
  }

  public async fetchTelemetry(): Promise<LdiMachine[]> {
    const tasks: Promise<LdiMachine[]>[] = [];
    const queryTimeout = Math.max(config.DB_TIMEOUT_MS || 5000, 6000);

    // Fetch all configured databases in parallel (from databases.json)
    const configuredPools = multiDb.getAllConfiguredPools();
    for (const { key, pool, spec } of configuredPools) {
      if (spec.enabled === false) continue;

      const query = multiDb.getQuery(key, {
        ALARM_WINDOW_MINUTES: config.ALARM_WINDOW_MINUTES,
        STALENESS_THRESHOLD_MINUTES: config.STALENESS_THRESHOLD_MINUTES,
      });
      if (!query) continue;

      tasks.push(
        this.queryWithTimeout(pool.query(query), queryTimeout, key)
          .then((res) => res.rows.map((r) => this.formatRow(r, key, spec.process_type)))
          .catch((err: any) => {
            console.warn(`[floorplan.broadcaster] Failed to query database "${key}":`, err.message);
            return [];
          })
      );
    }

    // Execute all queries in parallel; no single slow database can stall the broadcast tick
    const results = await Promise.allSettled(tasks);
    const allMachines: LdiMachine[] = [];

    for (const res of results) {
      if (res.status === 'fulfilled') {
        allMachines.push(...res.value);
      }
    }

    return allMachines;
  }

  private formatRow(row: any, dbKey = 'drill_db', defaultProcessType?: string): LdiMachine {
    if (!row || typeof row !== 'object') {
      return {} as any;
    }

    const { eqp_id, status, process_type, last_seen, db_key, ...rest } = row;
    const dynamicMetrics: Record<string, any> = { ...rest };

    // Dynamic numeric parsing: converts numeric strings from PostgreSQL into native numbers
    for (const [key, val] of Object.entries(dynamicMetrics)) {
      if (val !== null && typeof val === 'string' && val.trim() !== '' && !isNaN(Number(val))) {
        dynamicMetrics[key] = Number(val);
      }
    }

    return {
      ...dynamicMetrics,
      eqp_id: String(eqp_id ?? ''),
      status: Number(status ?? 0),
      process_type: process_type || defaultProcessType || 'DRILLING',
      last_seen: last_seen ? new Date(last_seen).toISOString() : null,
      db_key: dbKey,
    } as any;
  }

  public buildPayload(machines: LdiMachine[]): WsPayload {
    const machineMap: Record<string, LdiMachine> = {};
    const activeAlarms: string[] = [];

    for (const m of machines) {
      // Strict 1:1 Exact Match: Only exact equipment ID and explicit db_key:eqp_id
      machineMap[m.eqp_id] = m;
      if ((m as any).db_key) {
        machineMap[`${(m as any).db_key}:${m.eqp_id}`] = m;
      }

      if (m.status === 3) {
        activeAlarms.push(m.eqp_id);
      }
    }

    return {
      type: 'telemetry_update',
      timestamp: new Date().toISOString(),
      count: machines.length,
      machines: machineMap,
      list: machines,
      active_alarms: activeAlarms,
    };
  }

  private lastPollDurationMs = 0;
  private pollCount = 0;

  public getTelemetryStats() {
    return {
      activeClients: this.clients.size,
      lastPollDurationMs: this.lastPollDurationMs,
      machineCount: this.lastSnapshot.length,
      pollCount: this.pollCount,
    };
  }

  private async pollAndBroadcast() {
    if (this.isPolling) return;
    this.isPolling = true;
    const start = Date.now();

    try {
      const machines = await this.fetchTelemetry();
      this.lastSnapshot = machines;
      this.lastPollDurationMs = Date.now() - start;
      this.pollCount++;

      if (this.clients.size > 0 && machines.length > 0) {
        const payload = this.buildPayload(machines);
        const jsonStr = JSON.stringify(payload);

        for (const client of this.clients) {
          if (client.readyState === WebSocket.OPEN) {
            client.send(jsonStr);
          }
        }
      }
    } catch (err: any) {
      console.error('[floorplan.broadcaster] Poll error:', err.message);
    } finally {
      this.isPolling = false;
    }
  }
}

export const broadcaster = new Broadcaster();
