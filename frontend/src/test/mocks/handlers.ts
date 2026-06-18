import { http, HttpResponse, HttpHandler } from 'msw';
import type { FoodItem, PickupRecord, DashboardStats } from '@/types';
import { ALERT_LEVEL_PRIORITY } from '@/types';

type PickupHandler = (itemId: number, data: { quantity: number; volunteerName: string }) => {
  remainingQuantity: number;
  isArchived: boolean;
};

interface InMemoryState {
  inventory: FoodItem[];
  records: PickupRecord[];
}

let state: InMemoryState = {
  inventory: [],
  records: [],
};

export function setMockInventory(items: FoodItem[]) {
  state.inventory = [...items];
}

export function setMockRecords(records: PickupRecord[]) {
  state.records = [...records];
}

export function getMockInventory(): FoodItem[] {
  return [...state.inventory];
}

function buildDashboard(): DashboardStats {
  const stats: DashboardStats = {
    normal: 0,
    warning: 0,
    urgent: 0,
    expired: 0,
    priorityList: [],
  };
  for (const item of state.inventory) {
    if (!item.isArchived && item.quantity > 0) {
      if (item.alertLevel in stats) {
        (stats as any)[item.alertLevel] += 1;
      }
      if (item.alertLevel !== 'normal') {
        stats.priorityList.push(item);
      }
    }
  }
  stats.priorityList.sort((a, b) => {
    const pa = (ALERT_LEVEL_PRIORITY as any)[a.alertLevel] ?? 99;
    const pb = (ALERT_LEVEL_PRIORITY as any)[b.alertLevel] ?? 99;
    if (pa !== pb) return pa - pb;
    return a.daysRemaining - b.daysRemaining;
  });
  stats.priorityList = stats.priorityList.slice(0, 10);
  return stats;
}

export const defaultHandlers: HttpHandler[] = [
  http.get('/api/health', () => {
    return HttpResponse.json({ status: 'ok', timestamp: new Date().toISOString() });
  }),

  http.get('/api/dashboard', () => {
    return HttpResponse.json(buildDashboard());
  }),

  http.get('/api/inventory', ({ request }) => {
    const url = new URL(request.url);
    const alertLevel = url.searchParams.get('alertLevel');
    let list = state.inventory.filter((i) => !i.isArchived && i.quantity > 0);
    if (alertLevel) {
      list = list.filter((i) => i.alertLevel === alertLevel);
    }
    return HttpResponse.json(list);
  }),

  http.get('/api/pickup-records', () => {
    return HttpResponse.json(state.records.slice(0, 50));
  }),

  http.post('/api/refresh-alerts', () => {
    return HttpResponse.json({ updated: 0 });
  }),

  http.post('/api/inventory/:id/pickup', async ({ params, request }) => {
    const id = Number(params.id);
    const body = (await request.json()) as { quantity: number; volunteerName: string };
    const item = state.inventory.find((i) => i.id === id);
    if (!item) {
      return new HttpResponse(JSON.stringify({ error: '库存不存在' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }
    if (item.quantity < body.quantity) {
      return new HttpResponse(JSON.stringify({ error: `库存不足，剩余 ${item.quantity}` }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }
    const remaining = item.quantity - body.quantity;
    const isArchived = remaining === 0;
    state.inventory = state.inventory.map((i) =>
      i.id === id ? { ...i, quantity: remaining, isArchived } : i,
    );
    state.records.unshift({
      id: Date.now(),
      foodItemId: id,
      foodItemName: item.name,
      quantity: body.quantity,
      volunteerName: body.volunteerName,
      createdAt: new Date().toISOString(),
    });
    return HttpResponse.json({ id, remainingQuantity: remaining, isArchived });
  }),
];
