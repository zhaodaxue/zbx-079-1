import { Router, Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { createInventoryController } from '../controllers/inventoryController.js';
import { createPickupController } from '../controllers/pickupController.js';
import { createDashboardController } from '../controllers/dashboardController.js';
import { refreshAllAlerts } from '../services/alertService.js';

export function createRoutes(prisma: PrismaClient): Router {
  const router = Router();
  const inventory = createInventoryController(prisma);
  const pickup = createPickupController(prisma);
  const dashboard = createDashboardController(prisma);

  router.get('/health', (_req: Request, res: Response) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
  });

  router.get('/dashboard', dashboard.stats);

  router.get('/inventory', inventory.list);
  router.get('/inventory/:id', inventory.get);
  router.post('/inventory', inventory.create);
  router.post('/inventory/:id/pickup', pickup.create);

  router.get('/pickup-records', pickup.list);

  router.post('/refresh-alerts', async (_req: Request, res: Response) => {
    try {
      const result = await refreshAllAlerts(prisma);
      res.json(result);
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  return router;
}
