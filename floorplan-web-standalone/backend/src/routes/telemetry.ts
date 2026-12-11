import { Router, Request, Response } from 'express';
import { broadcaster } from '../broadcaster.js';

export const telemetryRouter = Router();

telemetryRouter.get('/snapshot', async (req: Request, res: Response) => {
  try {
    const machines = await broadcaster.fetchTelemetry();
    const payload = broadcaster.buildPayload(machines);
    res.json(payload);
  } catch (err: any) {
    console.error('[floorplan.routes.telemetry] Failed to fetch snapshot:', err.message);
    res.status(500).json({ error: err.message });
  }
});
