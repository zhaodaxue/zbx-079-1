import type { AlertLevel } from '@/types';

export function formatDate(iso: string): string {
  const d = new Date(iso);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function formatDateTime(iso: string): string {
  const d = new Date(iso);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${y}-${m}-${day} ${hh}:${mm}`;
}

export const ALERT_STYLE: Record<AlertLevel, string> = {
  normal: 'badge bg-normal-bg text-normal-text border-normal-border',
  warning: 'badge bg-warning-bg text-warning-text border-warning-border',
  urgent: 'badge bg-urgent-bg text-urgent-text border-urgent-border',
  expired: 'badge bg-expired-bg text-expired-text border-expired-border',
};

export const CARD_STYLE: Record<AlertLevel, string> = {
  normal: 'bg-gradient-to-br from-emerald-50 to-emerald-100 text-emerald-900 border-emerald-200',
  warning: 'bg-gradient-to-br from-amber-50 to-amber-100 text-amber-900 border-amber-200',
  urgent: 'bg-gradient-to-br from-orange-50 to-orange-100 text-orange-900 border-orange-200',
  expired: 'bg-gradient-to-br from-red-50 to-red-100 text-red-900 border-red-200',
};
