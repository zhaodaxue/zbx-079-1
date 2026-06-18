import { PrismaClient, FoodItem } from '@prisma/client';

export type AlertLevel = 'normal' | 'warning' | 'urgent' | 'expired';

export function daysFromNow(target: Date): number {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const t = new Date(target);
  t.setHours(0, 0, 0, 0);
  return Math.ceil((t.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
}

export function computeAlertLevel(daysRemaining: number): { alertLevel: AlertLevel; daysRemaining: number } {
  if (daysRemaining <= 0) return { alertLevel: 'expired', daysRemaining };
  if (daysRemaining <= 3) return { alertLevel: 'urgent', daysRemaining };
  if (daysRemaining <= 7) return { alertLevel: 'warning', daysRemaining };
  return { alertLevel: 'normal', daysRemaining };
}

export function computeAlertForItem(expiryDate: Date | string): { alertLevel: AlertLevel; daysRemaining: number } {
  const date = typeof expiryDate === 'string' ? new Date(expiryDate) : expiryDate;
  const days = daysFromNow(date);
  return computeAlertLevel(days);
}

export async function refreshAllAlerts(prisma: PrismaClient): Promise<{ updated: number }> {
  const items = await prisma.foodItem.findMany({
    where: { isArchived: false },
  });

  let updated = 0;
  for (const item of items) {
    const { alertLevel, daysRemaining } = computeAlertForItem(item.expiryDate);
    if (item.alertLevel !== alertLevel || item.daysRemaining !== daysRemaining) {
      await prisma.foodItem.update({
        where: { id: item.id },
        data: { alertLevel, daysRemaining },
      });
      updated++;
    }
  }

  console.log(`[AlertService] Refreshed alerts: ${updated} items updated`);
  return { updated };
}

export const ALERT_LEVEL_PRIORITY: Record<AlertLevel, number> = {
  expired: 0,
  urgent: 1,
  warning: 2,
  normal: 3,
};

export function sortByAlertPriority(items: FoodItem[]): FoodItem[] {
  return [...items].sort((a, b) => {
    const pa = ALERT_LEVEL_PRIORITY[a.alertLevel as AlertLevel] ?? 99;
    const pb = ALERT_LEVEL_PRIORITY[b.alertLevel as AlertLevel] ?? 99;
    if (pa !== pb) return pa - pb;
    return a.daysRemaining - b.daysRemaining;
  });
}
