import { PrismaClient, PickupRecord } from '@prisma/client';
import { decreaseQuantity } from './inventoryService.js';

export interface CreatePickupInput {
  foodItemId: number;
  quantity: number;
  volunteerName: string;
}

export async function createPickupRecord(
  prisma: PrismaClient,
  input: CreatePickupInput,
): Promise<{ record: PickupRecord; remainingQuantity: number; archived: boolean }> {
  return prisma.$transaction(async (tx) => {
    const { item, archived } = await decreaseQuantity(tx as any, input.foodItemId, input.quantity);

    const record = await tx.pickupRecord.create({
      data: {
        foodItemId: input.foodItemId,
        quantity: input.quantity,
        volunteerName: input.volunteerName.trim(),
      },
    });

    return {
      record,
      remainingQuantity: item.quantity,
      archived,
    };
  });
}

export async function listPickupRecords(
  prisma: PrismaClient,
  limit = 50,
): Promise<any[]> {
  const records = await prisma.pickupRecord.findMany({
    take: limit,
    orderBy: { createdAt: 'desc' },
    include: {
      foodItem: {
        select: { name: true },
      },
    },
  });

  return records.map((r) => ({
    id: r.id,
    foodItemId: r.foodItemId,
    foodItemName: r.foodItem.name,
    quantity: r.quantity,
    volunteerName: r.volunteerName,
    createdAt: r.createdAt,
  }));
}
