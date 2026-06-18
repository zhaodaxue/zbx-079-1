import type { AlertLevel } from '@/types';

export function daysFromNow(target: string | Date): number {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const t = typeof target === 'string' ? new Date(target) : target;
  t.setHours(0, 0, 0, 0);
  return Math.ceil((t.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
}

export function computeAlertLevel(daysRemaining: number): { alertLevel: AlertLevel; daysRemaining: number } {
  if (daysRemaining <= 0) return { alertLevel: 'expired', daysRemaining };
  if (daysRemaining <= 3) return { alertLevel: 'urgent', daysRemaining };
  if (daysRemaining <= 7) return { alertLevel: 'warning', daysRemaining };
  return { alertLevel: 'normal', daysRemaining };
}

export function computeAlertForItem(expiryDate: string | Date): { alertLevel: AlertLevel; daysRemaining: number } {
  const days = daysFromNow(expiryDate);
  return computeAlertLevel(days);
}
