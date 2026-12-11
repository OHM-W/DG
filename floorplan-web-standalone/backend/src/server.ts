import http from 'http';
import express from 'express';
import cors from 'cors';
import { WebSocketServer } from 'ws';
import { config } from './config.js';
import { db } from './db.js';
import { broadcaster } from './broadcaster.js';
import { healthRouter } from './routes/health.js';
import { layoutRouter } from './routes/layout.js';
import { telemetryRouter } from './routes/telemetry.js';

const app = express();

// Middleware
app.use(cors({ origin: config.CORS_ORIGINS.includes('*') ? '*' : config.CORS_ORIGINS }));
app.use(express.json({ limit: '10mb' }));

// Process Resilience Handlers
process.on('unhandledRejection', (reason, promise) => {
  console.error('[floorplan.main] Unhandled Rejection at:', promise, 'reason:', reason);
});

process.on('uncaughtException', (err) => {
  console.error('[floorplan.main] Uncaught Exception thrown:', err);
});

// REST Routes
app.use('/api', healthRouter);
app.use('/api', layoutRouter);
app.use('/api', telemetryRouter);

app.get('/', (req, res) => {
  res.json({
    service: config.APP_NAME,
    runtime: `Node.js ${process.version}`,
    status: 'running',
    endpoints: {
      health: '/api/health',
      snapshot: '/api/snapshot',
      layout: '/api/layout',
      websocket: '/ws/ldi',
    },
  });
});

// Create HTTP Server
const server = http.createServer(app);

// Create WebSocket Server attached to HTTP Server
const wss = new WebSocketServer({ server, path: '/ws/ldi' });

wss.on('connection', (ws, req) => {
  broadcaster.addClient(ws);
});

// Server Initialization
async function bootstrap() {
  console.log(`[floorplan.main] Initializing ${config.APP_NAME} (Node.js runtime)...`);

  // Connect to database with retry
  const dbConnected = await db.connectWithRetry(5, 1000);
  if (!dbConnected) {
    console.warn('[floorplan.main] Primary database connection could not be established during bootstrap. Broadcaster continuing with configured DBs.');
  }

  // Start background telemetry broadcaster loop
  broadcaster.start();

  // Start HTTP and WebSocket listener
  server.listen(config.PORT, '0.0.0.0', () => {
    console.log(`[floorplan.main] Server running on http://0.0.0.0:${config.PORT}`);
    console.log(`[floorplan.main] WebSocket active on ws://0.0.0.0:${config.PORT}/ws/ldi`);
  });
}

// Graceful Shutdown
async function shutdown() {
  console.log('[floorplan.main] Shutting down gracefully...');

  // 5s force exit watchdog timer to prevent container hangs
  const forceExitTimer = setTimeout(() => {
    console.error('[floorplan.main] Forced exit: graceful shutdown timed out after 5000ms.');
    process.exit(1);
  }, 5000);
  forceExitTimer.unref();

  try {
    broadcaster.stop();
    wss.close();
    server.close(async () => {
      try {
        await db.disconnect();
      } catch (e: any) {
        console.error('[floorplan.main] Error disconnecting db:', e.message);
      }
      console.log('[floorplan.main] Shutdown complete.');
      process.exit(0);
    });
  } catch (err: any) {
    console.error('[floorplan.main] Error during shutdown:', err.message);
    process.exit(1);
  }
}

process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);

bootstrap().catch((err) => {
  console.error('[floorplan.main] Fatal bootstrap error:', err);
  process.exit(1);
});
