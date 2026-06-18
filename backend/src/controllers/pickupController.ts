import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { z } from 'zod';
import { createPickupRecord, listPickupRecords } from '../services/pickupService.js';

const createSchema = z.object({
  quantity: z.number().int().min(1, '领取数量必须大于 0'),
  volunteerName: z.string().min(1, '志愿者姓名不能为空'),
});

export function createPickupController(prisma: PrismaClient) {
  async function create(req: Request, res: Response) {
    try {
      const id = parseInt(req.params.id, 10);
      const parsed = createSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({
          error: '参数验证失败',
          details: parsed.error.flatten().fieldErrors,
        });
      }

      const result = await createPickupRecord(prisma, {
        foodItemId: id,
        quantity: parsed.data.quantity,
        volunteerName: parsed.data.volunteerName,
      });

      res.json({
        id,
        remainingQuantity: result.remainingQuantity,
        isArchived: result.archived,
      });
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  }

  async function list(_req: Request, res: Response) {
    try {
      const records = await listPickupRecords(prisma);
      res.json(records);
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  }

  return { create, list };
}
