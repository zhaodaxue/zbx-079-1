import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { z } from 'zod';
import {
  createInventoryItem,
  listInventoryItems,
  getInventoryItem,
  ListInventoryQuery,
} from '../services/inventoryService.js';
import { AlertLevel } from '../services/alertService.js';

const createSchema = z.object({
  name: z.string().min(1, '品名不能为空'),
  quantity: z.number().int().min(1, '数量必须大于 0'),
  expiryDate: z.string().min(1, '保质期不能为空'),
  shelfNumber: z.string().min(1, '货架号不能为空'),
});

export function createInventoryController(prisma: PrismaClient) {
  async function list(req: Request, res: Response) {
    try {
      const query: ListInventoryQuery = {};
      if (req.query.alertLevel && typeof req.query.alertLevel === 'string') {
        query.alertLevel = req.query.alertLevel as AlertLevel;
      }
      if (req.query.sortBy && typeof req.query.sortBy === 'string') {
        query.sortBy = req.query.sortBy as any;
      }
      if (req.query.sortOrder && typeof req.query.sortOrder === 'string') {
        query.sortOrder = req.query.sortOrder as any;
      }
      if (req.query.includeArchived === 'true') {
        query.includeArchived = true;
      }

      const items = await listInventoryItems(prisma, query);
      res.json(items);
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  }

  async function get(req: Request, res: Response) {
    try {
      const id = parseInt(req.params.id, 10);
      const item = await getInventoryItem(prisma, id);
      if (!item) {
        return res.status(404).json({ error: '库存不存在' });
      }
      res.json(item);
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  }

  async function create(req: Request, res: Response) {
    try {
      const parsed = createSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({
          error: '参数验证失败',
          details: parsed.error.flatten().fieldErrors,
        });
      }

      const item = await createInventoryItem(prisma, parsed.data);
      res.status(201).json(item);
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  }

  return { list, get, create };
}
