import { PrismaClient, FoodItem } from '@prisma/client';
import { computeAlertForItem, sortByAlertPriority, AlertLevel } from './alertService.js';

export interface CreateInventoryInput {
  name: string;
  quantity: number;
  expiryDate: string;
  shelfNumber: string;
}

export interface ListInventoryQuery {
  alertLevel?: AlertLevel;
  sortBy?: 'daysRemaining' | 'expiryDate' | 'createdAt' | 'name';
  sortOrder?: 'asc' | 'desc';
  includeArchived?: boolean;
}

export async function createInventoryItem(
  prisma: PrismaClient,
  input: CreateInventoryInput,
): Promise<FoodItem> {
  const { alertLevel, daysRemaining } = computeAlertForItem(input.expiryDate);

  return prisma.foodItem.create({
    data: {
      name: input.name.trim(),
      quantity: input.quantity,
      expiryDate: new Date(input.expiryDate),
      shelfNumber: input.shelfNumber.trim(),
      alertLevel,
      daysRemaining,
    },
  });
}

export async function listInventoryItems(
  prisma: PrismaClient,
  query: ListInventoryQuery = {},
): Promise<FoodItem[]> {
  const where: any = {};
  if (query.alertLevel) {
    where.alertLevel = query.alertLevel;
  }
  if (!query.includeArchived) {
    where.isArchived = false;
  }
  where.quantity = { gt: 0 };

  const orderBy: any = {};
  if (query.sortBy) {
    orderBy[query.sortBy] = query.sortOrder || 'asc';
  }

  let items = await prisma.foodItem.findMany({
    where,
    orderBy: query.sortBy ? orderBy : undefined,
  });

  if (!query.sortBy) {
    items = sortByAlertPriority(items);
  }

  return items;
}

export async function getInventoryItem(
  prisma: PrismaClient,
  id: number,
): Promise<FoodItem | null> {
  return prisma.foodItem.findUnique({ where: { id } });
}

export async function decreaseQuantity(
  prisma: PrismaClient,
  id: number,
  amount: number,
): Promise<{ item: FoodItem; archived: boolean }> {
  const current = await prisma.foodItem.findUnique({ where: { id } });
  if (!current) {
    throw new Error('库存不存在');
  }
  if (current.quantity < amount) {
    throw new Error(`库存不足，剩余 ${current.quantity}，请求 ${amount}`);
  }

  const remaining = current.quantity - amount;
  const isArchived = remaining === 0;

  const item = await prisma.foodItem.update({
    where: { id },
    data: {
      quantity: remaining,
      isArchived,
    },
  });

  return { item, archived: isArchived };
}
