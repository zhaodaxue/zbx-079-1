import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { sortByAlertPriority } from '../services/alertService.js';

export interface DashboardStats {
  normal: number;
  warning: number;
  urgent: number;
  expired: number;
  priorityList: any[];
}

export function createDashboardController(prisma: PrismaClient) {
  async function stats(_req: Request, res: Response) {
    try {
      const items = await prisma.foodItem.findMany({
        where: { isArchived: false, quantity: { gt: 0 } },
      });

      const stats: DashboardStats = {
        normal: 0,
        warning: 0,
        urgent: 0,
        expired: 0,
        priorityList: [],
      };

      for (const item of items) {
        if (item.alertLevel === 'normal') stats.normal++;
        else if (item.alertLevel === 'warning') stats.warning++;
        else if (item.alertLevel === 'urgent') stats.urgent++;
        else if (item.alertLevel === 'expired') stats.expired++;
      }

      const priority = items.filter(
        (i) => i.alertLevel === 'urgent' || i.alertLevel === 'warning' || i.alertLevel === 'expired',
      );
      stats.priorityList = sortByAlertPriority(priority).slice(0, 10);

      res.json(stats);
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  }

  return { stats };
}
