import type { FoodItem, PickupRecord, DashboardStats, AlertLevel } from '@/types';

export function futureDate(daysFromNow: number): string {
  const d = new Date();
  d.setDate(d.getDate() + daysFromNow);
  return d.toISOString();
}

let idCounter = 1;
export function nextId() {
  return idCounter++;
}

export function createFoodItem(
  partial: Partial<FoodItem> & { name: string; alertLevel: AlertLevel },
): FoodItem {
  const daysMap: Record<AlertLevel, number> = {
    normal: 30,
    warning: 5,
    urgent: 2,
    expired: -1,
  };
  const days = partial.daysRemaining ?? daysMap[partial.alertLevel];
  return {
    id: partial.id ?? nextId(),
    name: partial.name,
    quantity: partial.quantity ?? 10,
    expiryDate: partial.expiryDate ?? futureDate(days),
    shelfNumber: partial.shelfNumber ?? 'A-01',
    alertLevel: partial.alertLevel,
    daysRemaining: days,
    isArchived: false,
    createdAt: partial.createdAt ?? new Date().toISOString(),
  };
}

export function createDashboardStats(partial: Partial<DashboardStats> = {}): DashboardStats {
  return {
    normal: partial.normal ?? 0,
    warning: partial.warning ?? 0,
    urgent: partial.urgent ?? 0,
    expired: partial.expired ?? 0,
    priorityList: partial.priorityList ?? [],
  };
}

export function createPickupRecord(partial: Partial<PickupRecord> = {}): PickupRecord {
  return {
    id: partial.id ?? nextId(),
    foodItemId: partial.foodItemId ?? 1,
    foodItemName: partial.foodItemName ?? '测试食品',
    quantity: partial.quantity ?? 1,
    volunteerName: partial.volunteerName ?? '测试志愿者',
    createdAt: partial.createdAt ?? new Date().toISOString(),
  };
}
