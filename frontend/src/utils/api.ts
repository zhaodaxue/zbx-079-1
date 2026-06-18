import type { FoodItem, DashboardStats, PickupRecord, AlertLevel } from '@/types';

const BASE = '/api';

async function handleRequest<T>(res: Response): Promise<T> {
  if (!res.ok) {
    let msg = `HTTP ${res.status}`;
    try {
      const data = await res.json();
      msg = data.error || msg;
    } catch {
      // ignore
    }
    throw new Error(msg);
  }
  if (res.status === 204) return undefined as unknown as T;
  return res.json() as Promise<T>;
}

export const api = {
  async health(): Promise<{ status: string }> {
    return handleRequest<{ status: string }>(await fetch(`${BASE}/health`));
  },

  async dashboard(): Promise<DashboardStats> {
    return handleRequest<DashboardStats>(await fetch(`${BASE}/dashboard`));
  },

  async listInventory(params?: { alertLevel?: AlertLevel; sortBy?: string; sortOrder?: 'asc' | 'desc' }): Promise<FoodItem[]> {
    const q = new URLSearchParams();
    if (params?.alertLevel) q.set('alertLevel', params.alertLevel);
    if (params?.sortBy) q.set('sortBy', params.sortBy);
    if (params?.sortOrder) q.set('sortOrder', params.sortOrder);
    const url = q.toString() ? `${BASE}/inventory?${q.toString()}` : `${BASE}/inventory`;
    return handleRequest<FoodItem[]>(await fetch(url));
  },

  async createInventory(data: { name: string; quantity: number; expiryDate: string; shelfNumber: string }): Promise<FoodItem> {
    return handleRequest<FoodItem>(
      await fetch(`${BASE}/inventory`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      }),
    );
  },

  async pickup(id: number, data: { quantity: number; volunteerName: string }): Promise<{ id: number; remainingQuantity: number; isArchived: boolean }> {
    return handleRequest<{ id: number; remainingQuantity: number; isArchived: boolean }>(
      await fetch(`${BASE}/inventory/${id}/pickup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      }),
    );
  },

  async listPickupRecords(): Promise<PickupRecord[]> {
    return handleRequest<PickupRecord[]>(await fetch(`${BASE}/pickup-records`));
  },

  async refreshAlerts(): Promise<{ updated: number }> {
    return handleRequest<{ updated: number }>(await fetch(`${BASE}/refresh-alerts`, { method: 'POST' }));
  },
};
