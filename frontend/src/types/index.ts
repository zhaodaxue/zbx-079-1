export type AlertLevel = 'normal' | 'warning' | 'urgent' | 'expired';

export interface FoodItem {
  id: number;
  name: string;
  quantity: number;
  expiryDate: string;
  shelfNumber: string;
  alertLevel: AlertLevel;
  daysRemaining: number;
  isArchived: boolean;
  createdAt: string;
}

export interface PickupRecord {
  id: number;
  foodItemId: number;
  foodItemName: string;
  quantity: number;
  volunteerName: string;
  createdAt: string;
}

export interface DashboardStats {
  normal: number;
  warning: number;
  urgent: number;
  expired: number;
  priorityList: FoodItem[];
}

export const ALERT_LABEL: Record<AlertLevel, string> = {
  normal: '正常',
  warning: '临期预警',
  urgent: '紧急',
  expired: '已过期',
};

export const ALERT_LEVEL_PRIORITY: Record<AlertLevel, number> = {
  expired: 0,
  urgent: 1,
  warning: 2,
  normal: 3,
};

export interface PickupFormState {
  quantity: number;
  volunteerName: string;
}

export interface PickupSubmitResult {
  id: number;
  remainingQuantity: number;
  isArchived: boolean;
}
