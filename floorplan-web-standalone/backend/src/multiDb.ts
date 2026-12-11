import pg from 'pg';
import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';
import { config } from './config.js';

// Ensure root or local .env is loaded if present
try {
  const envCandidates = [
    path.resolve(process.cwd(), '.env'),
    path.resolve(process.cwd(), '../.env'),
  ];
  for (const envPath of envCandidates) {
    if (fs.existsSync(envPath)) {
      dotenv.config({ path: envPath });
      break;
    }
  }
} catch {
  // ignore
}

const { Pool } = pg;

export interface DbConnectionSpec {
  key: string;
  type?: 'postgres' | 'timescaledb';
  host: string;
  host_env?: string;
  port: number;
  port_env?: string;
  database: string;
  database_env?: string;
  user: string;
  user_env?: string;
  password?: string;
  password_env?: string;
  isPrimary?: boolean;
  process_type?: string;
  query?: string;
  query_file?: string;
  enabled?: boolean;
}

export class MultiDbManager {
  private pools: Map<string, pg.Pool> = new Map();
  private specs: Map<string, DbConnectionSpec> = new Map();
  private queryCache: Map<string, string> = new Map();
  private dbConfigFile: string;

  constructor() {
    this.dbConfigFile = path.join(config.DATA_DIR, 'databases.json');

    // Load configured databases from databases.json
    this.loadFromConfigFile();
  }

  private resolveHost(host: string): string {
    // If running in Docker and host is 127.0.0.1 / localhost, redirect to host.docker.internal
    if (host === '127.0.0.1' || host === 'localhost') {
      const isDocker = fs.existsSync('/.dockerenv') || process.env.IS_DOCKER === 'true';
      if (isDocker) {
        return 'host.docker.internal';
      }
    }
    return host;
  }

  public registerPool(spec: DbConnectionSpec) {
    const key = spec.key.toLowerCase();
    this.specs.set(key, spec);

    const hostEnvVal = spec.host_env ? process.env[spec.host_env] : undefined;
    const rawHost = hostEnvVal || process.env[`${key.toUpperCase()}_HOST`] || spec.host || config.PGHOST;
    const resolvedHost = this.resolveHost(rawHost);

    const portEnvVal = spec.port_env ? process.env[spec.port_env] : undefined;
    const rawPortStr = portEnvVal || process.env[`${key.toUpperCase()}_PORT`];
    const resolvedPort = rawPortStr ? parseInt(rawPortStr, 10) : (spec.port || config.PGPORT);

    const resolvedDatabase = (spec.database_env ? process.env[spec.database_env] : undefined)
      ?? process.env[`${key.toUpperCase()}_DATABASE`]
      ?? spec.database
      ?? config.PGDATABASE;

    const resolvedUser = (spec.user_env ? process.env[spec.user_env] : undefined)
      ?? process.env[`${key.toUpperCase()}_USER`]
      ?? spec.user
      ?? config.PGUSER;

    const resolvedPassword = (spec.password_env ? process.env[spec.password_env] : undefined)
      ?? process.env[`${key.toUpperCase()}_PASSWORD`]
      ?? spec.password
      ?? config.PGPASSWORD;

    if (spec.type === 'postgres' || spec.type === 'timescaledb' || !spec.type) {
      try {
        const oldPool = this.pools.get(key);
        if (oldPool) {
          oldPool.end().catch((err) => {
            console.warn(`[multiDb:${key}] Failed to cleanly end previous pool:`, err.message);
          });
        }

        const pool = new Pool({
          host: resolvedHost,
          port: resolvedPort,
          database: resolvedDatabase,
          user: resolvedUser,
          password: resolvedPassword,
          min: 1,
          max: 5,
          connectionTimeoutMillis: config.DB_TIMEOUT_MS,
          idleTimeoutMillis: 30000,
          keepAlive: true,
          keepAliveInitialDelayMillis: 10000,
        });

        pool.on('error', (err) => {
          console.warn(`[multiDb:${key}] Database client warning:`, err.message);
        });

        this.pools.set(key, pool);
        console.log(`[multiDb] Registered database pool "${key}" -> ${resolvedHost}:${resolvedPort}/${resolvedDatabase}`);
      } catch (err: any) {
        console.error(`[multiDb] Failed to initialize pool for "${key}":`, err.message);
      }
    }
  }

  public loadFromConfigFile() {
    try {
      if (fs.existsSync(this.dbConfigFile)) {
        const raw = fs.readFileSync(this.dbConfigFile, 'utf-8');
        const dbConfigs = JSON.parse(raw);
        for (const [key, spec] of Object.entries(dbConfigs)) {
          if (typeof spec === 'object' && spec !== null) {
            this.registerPool({ key, ...(spec as any) });
          }
        }
      }
    } catch (err: any) {
      console.warn('[multiDb] Notice: could not load databases.json:', err.message);
    }
  }

  public getQuery(key: string, vars?: Record<string, string | number>): string | null {
    const lowerKey = key.toLowerCase();
    const spec = this.specs.get(lowerKey);
    if (!spec || spec.enabled === false) return null;

    let rawQuery: string | null = null;
    if (spec.query && spec.query.trim().length > 0) {
      rawQuery = spec.query.trim();
    } else if (spec.query_file) {
      if (this.queryCache.has(lowerKey)) {
        rawQuery = this.queryCache.get(lowerKey)!;
      } else {
        try {
          const candidatePaths = [
            path.resolve(config.DATA_DIR, spec.query_file),
            path.resolve(process.cwd(), spec.query_file),
            path.resolve(spec.query_file),
          ];
          for (const p of candidatePaths) {
            if (fs.existsSync(p)) {
              rawQuery = fs.readFileSync(p, 'utf-8').trim();
              this.queryCache.set(lowerKey, rawQuery);
              break;
            }
          }
          if (!rawQuery) {
            console.warn(`[multiDb:${key}] query_file not found: ${spec.query_file}`);
          }
        } catch (err: any) {
          console.warn(`[multiDb:${key}] Failed to load query_file:`, err.message);
        }
      }
    }

    if (!rawQuery) return null;

    if (vars) {
      let interpolated = rawQuery;
      for (const [k, v] of Object.entries(vars)) {
        interpolated = interpolated.replace(new RegExp(`\\{\\{${k}\\}\\}`, 'g'), String(v));
        interpolated = interpolated.replace(new RegExp(`\\$\\{config\\.${k}\\}`, 'g'), String(v));
      }
      return interpolated;
    }

    return rawQuery;
  }

  public getAllConfiguredPools(): Array<{ key: string; pool: pg.Pool; spec: DbConnectionSpec }> {
    const list: Array<{ key: string; pool: pg.Pool; spec: DbConnectionSpec }> = [];
    for (const [key, pool] of this.pools.entries()) {
      const spec = this.specs.get(key);
      if (spec) {
        list.push({ key, pool, spec });
      }
    }
    return list;
  }


}

export const multiDb = new MultiDbManager();
