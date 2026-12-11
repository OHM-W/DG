import { Router, Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { config } from '../config.js';
import { LayoutData, MachineCustomDef } from '../types.js';

export const layoutRouter = Router();

layoutRouter.get('/layout', async (req: Request, res: Response) => {
  try {
    try {
      const raw = await fs.promises.readFile(config.LAYOUT_FILE, 'utf-8');
      const data = JSON.parse(raw);
      return res.json({ custom: true, ...data });
    } catch (err: any) {
      if (err.code === 'ENOENT') {
        return res.json({ custom: false, machines: [], deletedIds: [] });
      }
      throw err;
    }
  } catch (err: any) {
    console.error('[floorplan.routes.layout] Failed to read custom layout:', err.message);
    return res.json({ custom: false, machines: [], deletedIds: [] });
  }
});

layoutRouter.post('/layout', async (req: Request, res: Response) => {
  try {
    if (
      !req.body ||
      typeof req.body !== 'object' ||
      !Array.isArray(req.body.machines) ||
      !Array.isArray(req.body.deletedIds) ||
      req.body.machines.length > 5000
    ) {
      return res.status(400).json({ error: 'Invalid payload' });
    }

    const { machines, deletedIds } = req.body as {
      machines: MachineCustomDef[];
      deletedIds: string[];
    };

    await fs.promises.mkdir(config.DATA_DIR, { recursive: true });

    const data: LayoutData = {
      custom: true,
      machines,
      deletedIds,
    };

    await fs.promises.writeFile(config.LAYOUT_FILE, JSON.stringify(data, null, 2), 'utf-8');
    console.log(`[floorplan.routes.layout] Saved ${machines.length} custom machines (deleted: ${deletedIds.length})`);

    return res.json({
      status: 'success',
      machine_count: machines.length,
    });
  } catch (err: any) {
    console.error('[floorplan.routes.layout] Failed to save custom layout:', err.message);
    return res.status(500).json({ error: err.message });
  }
});

layoutRouter.delete('/layout', async (req: Request, res: Response) => {
  try {
    try {
      await fs.promises.unlink(config.LAYOUT_FILE);
      console.log('[floorplan.routes.layout] Custom layout reset to default.');
    } catch (err: any) {
      if (err.code !== 'ENOENT') {
        throw err;
      }
    }
    return res.json({ status: 'reset' });
  } catch (err: any) {
    console.error('[floorplan.routes.layout] Failed to reset layout:', err.message);
    return res.status(500).json({ error: err.message });
  }
});
