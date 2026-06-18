import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle,
  AlertTriangle,
  AlertOctagon,
  XCircle,
  Package,
  RefreshCw,
  ChevronRight,
  PackagePlus,
  Boxes,
  Sparkles,
} from 'lucide-react';
import { api } from '@/utils/api';
import type { DashboardStats, FoodItem, PickupRecord, AlertLevel } from '@/types';
import PriorityRow from '@/components/PriorityRow';
import ItemDetailPanel from '@/components/ItemDetailPanel';
import MobilePickupDrawer from '@/components/MobilePickupDrawer';

const statsConfig: { key: AlertLevel; label: string; icon: any; color: string }[] = [
  { key: 'expired', label: '已过期', icon: XCircle, color: 'from-red-500 to-red-600' },
  { key: 'urgent', label: '紧急 (3天内)', icon: AlertOctagon, color: 'from-orange-500 to-orange-600' },
  { key: 'warning', label: '临期预警 (7天内)', icon: AlertTriangle, color: 'from-amber-500 to-amber-600' },
  { key: 'normal', label: '正常', icon: CheckCircle, color: 'from-emerald-500 to-emerald-600' },
];

function useIsMobile(breakpoint = 768): boolean {
  const [isMobile, setIsMobile] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return window.innerWidth < breakpoint;
  });

  useEffect(() => {
    const mq = window.matchMedia(`(max-width: ${breakpoint - 1}px)`);
    const listener = () => setIsMobile(mq.matches);
    mq.addEventListener('change', listener);
    return () => mq.removeEventListener('change', listener);
  }, [breakpoint]);

  return isMobile;
}

export default function Dashboard() {
  const isMobile = useIsMobile();

  const [priorityList, setPriorityList] = useState<FoodItem[]>([]);
  const [stats, setStats] = useState<Pick<DashboardStats, AlertLevel>>({
    normal: 0,
    warning: 0,
    urgent: 0,
    expired: 0,
  });
  const [pickupRecords, setPickupRecords] = useState<PickupRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [submittingId, setSubmittingId] = useState<number | null>(null);

  const [detailItem, setDetailItem] = useState<FoodItem | null>(null);
  const [mobileDrawerItem, setMobileDrawerItem] = useState<FoodItem | null>(null);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);

  const loadDashboard = useCallback(async () => {
    try {
      setError(null);
      const [dashboardData, records] = await Promise.all([
        api.dashboard(),
        api.listPickupRecords(),
      ]);
      setStats({
        normal: dashboardData.normal,
        warning: dashboardData.warning,
        urgent: dashboardData.urgent,
        expired: dashboardData.expired,
      });
      setPriorityList(dashboardData.priorityList);
      setPickupRecords(records);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  async function handleRefresh() {
    setRefreshing(true);
    try {
      await api.refreshAlerts();
      await loadDashboard();
    } finally {
      setRefreshing(false);
    }
  }

  function handleOpenDetail(item: FoodItem) {
    setDetailItem(item);
  }

  function handleOpenMobilePickup(item: FoodItem) {
    setMobileDrawerItem(item);
    setMobileDrawerOpen(true);
  }

  async function handlePickup(
    itemId: number,
    data: { quantity: number; volunteerName: string },
  ) {
    const targetItem = priorityList.find((i) => i.id === itemId);
    if (!targetItem) return;

    setSubmittingId(itemId);
    try {
      const result = await api.pickup(itemId, data);

      const pickedQty = data.quantity;
      const newRecord: PickupRecord = {
        id: Date.now(),
        foodItemId: itemId,
        foodItemName: targetItem.name,
        quantity: pickedQty,
        volunteerName: data.volunteerName,
        createdAt: new Date().toISOString(),
      };
      setPickupRecords((prev) => [newRecord, ...prev]);

      setDetailItem((cur) => {
        if (!cur || cur.id !== itemId) return cur;
        return {
          ...cur,
          quantity: result.remainingQuantity,
          isArchived: result.isArchived,
        };
      });

      if (result.isArchived) {
        const newList = priorityList.filter((i) => i.id !== itemId);
        const newStats = {
          ...stats,
          [targetItem.alertLevel]: Math.max(0, stats[targetItem.alertLevel] - 1),
        };

        const hasMoreAlertItems =
          newStats.expired + newStats.urgent + newStats.warning > 0;

        if (newList.length === 0 && hasMoreAlertItems) {
          const fresh = await api.dashboard();
          setStats({
            normal: fresh.normal,
            warning: fresh.warning,
            urgent: fresh.urgent,
            expired: fresh.expired,
          });
          setPriorityList(fresh.priorityList);
        } else {
          setPriorityList(newList);
          setStats(newStats);
        }
      } else {
        setPriorityList((prev) =>
          prev.map((i) =>
            i.id === itemId ? { ...i, quantity: result.remainingQuantity } : i,
          ),
        );
      }
    } finally {
      setSubmittingId(null);
    }
  }

  const totalAlertSkus =
    stats.normal + stats.warning + stats.urgent + stats.expired;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-gray-900">临期发放工作台</h1>
          <p className="text-sm text-gray-500 mt-0.5">
            总库存 <span className="font-semibold text-gray-700">{totalAlertSkus}</span> 个 SKU，需优先处理{' '}
            <span className="font-semibold text-gray-700">{priorityList.length}</span> 项
          </p>
        </div>
        <button
          onClick={handleRefresh}
          disabled={refreshing}
          className="btn-secondary self-start sm:self-auto"
        >
          <RefreshCw
            className={`w-4 h-4 mr-1.5 ${refreshing ? 'animate-spin' : ''}`}
          />
          {refreshing ? '刷新中...' : '刷新预警'}
        </button>
      </div>

      {loading ? (
        <div className="py-16 text-center text-gray-500">加载中...</div>
      ) : error ? (
        <div className="p-6 bg-red-50 border border-red-200 rounded-xl text-red-700">
          加载失败：{error}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {statsConfig.map((cfg) => {
              const value = stats[cfg.key];
              return (
                <div
                  key={cfg.key}
                  className={`relative overflow-hidden rounded-xl p-4 md:p-5 text-white bg-gradient-to-br ${cfg.color} shadow-md transition-all duration-300`}
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="text-xs md:text-sm opacity-90">{cfg.label}</p>
                      <p className="text-3xl md:text-4xl font-bold mt-1 tabular-nums">
                        {value}
                      </p>
                    </div>
                    <cfg.icon className="w-7 h-7 md:w-8 md:h-8 opacity-80" />
                  </div>
                  <div className="absolute -right-4 -bottom-4 w-20 h-20 rounded-full bg-white/10" />
                </div>
              );
            })}
          </div>

          <div className="card p-5 md:p-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-amber-500" />
                  今日优先发放清单
                </h2>
                <p className="text-sm text-gray-500 mt-0.5">
                  按紧急程度排序，就地发放，无需跳转
                </p>
              </div>
              <Link
                to="/inventory"
                className="text-sm text-brand-600 hover:text-brand-700 inline-flex items-center"
              >
                查看全部
                <ChevronRight className="w-4 h-4 ml-0.5" />
              </Link>
            </div>

            {priorityList.length === 0 ? (
              <div className="py-14 md:py-20 text-center">
                <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-emerald-50 flex items-center justify-center">
                  <CheckCircle className="w-8 h-8 text-emerald-500" />
                </div>
                <p className="text-lg font-semibold text-gray-800">
                  太棒了！暂无临期或过期食品
                </p>
                <p className="text-sm text-gray-500 mt-1.5 mb-6 max-w-sm mx-auto">
                  所有食品都处于正常状态，或已全部发放完毕。
                </p>
                <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5">
                  <Link to="/stock-in" className="btn-primary">
                    <PackagePlus className="w-4 h-4 mr-1.5" />
                    新增入库
                  </Link>
                  <Link to="/inventory" className="btn-secondary">
                    <Boxes className="w-4 h-4 mr-1.5" />
                    查看库存列表
                  </Link>
                </div>
              </div>
            ) : (
              <div className="overflow-x-auto -mx-5 md:-mx-6">
                <table className="min-w-full">
                  <thead>
                    <tr className="text-left text-xs text-gray-500 border-b border-gray-100">
                      <th className="px-4 md:px-6 py-2.5 font-medium">品名</th>
                      <th className="px-4 md:px-6 py-2.5 font-medium hidden md:table-cell">
                        状态
                      </th>
                      <th className="px-4 md:px-6 py-2.5 font-medium">剩余天数</th>
                      <th className="px-4 md:px-6 py-2.5 font-medium">数量</th>
                      <th className="px-4 md:px-6 py-2.5 font-medium hidden md:table-cell">
                        保质期
                      </th>
                      <th className="px-4 md:px-6 py-2.5 font-medium hidden md:table-cell">
                        货架
                      </th>
                      <th className="px-4 md:px-6 py-2.5 font-medium text-right">
                        操作
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50">
                    {priorityList.map((item) =>
                      isMobile ? (
                        <MobilePriorityRow
                          key={item.id}
                          item={item}
                          onOpenDetail={handleOpenDetail}
                          onOpenPickup={handleOpenMobilePickup}
                        />
                      ) : (
                        <PriorityRow
                          key={item.id}
                          item={item}
                          onPickup={handlePickup}
                          onOpenDetail={handleOpenDetail}
                          submittingId={submittingId}
                        />
                      ),
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}

      <ItemDetailPanel
        item={detailItem}
        pickupRecords={pickupRecords}
        onClose={() => setDetailItem(null)}
      />

      <MobilePickupDrawer
        item={mobileDrawerItem}
        open={mobileDrawerOpen}
        onClose={() => setMobileDrawerOpen(false)}
        onPickup={handlePickup}
        submitting={submittingId !== null && mobileDrawerItem?.id === submittingId}
      />
    </div>
  );
}

function MobilePriorityRow({
  item,
  onOpenDetail,
  onOpenPickup,
}: {
  item: FoodItem;
  onOpenDetail: (item: FoodItem) => void;
  onOpenPickup: (item: FoodItem) => void;
}) {
  return (
    <tr className="hover:bg-gray-50/60 transition">
      <td className="px-4 py-3" colSpan={7}>
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-medium text-gray-900">{item.name}</span>
              <span
                className={
                  item.daysRemaining <= 0
                    ? 'text-xs font-semibold text-red-600'
                    : 'text-xs text-gray-600'
                }
              >
                {item.daysRemaining > 0
                  ? `剩 ${item.daysRemaining} 天`
                  : `过期 ${Math.abs(item.daysRemaining)} 天`}
              </span>
            </div>
            <p className="text-xs text-gray-500 mt-1">
              货架 {item.shelfNumber} · 数量{' '}
              <span className="font-semibold text-gray-700">{item.quantity}</span>
            </p>
          </div>
          <div className="flex items-center gap-1.5 flex-shrink-0">
            <button
              type="button"
              onClick={() => onOpenDetail(item)}
              className="w-9 h-9 rounded-md border border-gray-200 bg-white flex items-center justify-center text-gray-600 hover:bg-gray-50 active:scale-95 transition"
              aria-label="详情"
            >
              <Package className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onOpenPickup(item)}
              disabled={item.quantity === 0}
              className="h-9 px-3 rounded-md bg-brand-500 text-white text-sm font-medium hover:bg-brand-600 active:scale-95 disabled:opacity-50 transition"
            >
              发放
            </button>
          </div>
        </div>
      </td>
    </tr>
  );
}
