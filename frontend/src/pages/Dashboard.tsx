import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle, AlertTriangle, AlertOctagon, XCircle, Package, RefreshCw, ChevronRight } from 'lucide-react';
import { api } from '@/utils/api';
import type { DashboardStats, FoodItem } from '@/types';
import AlertBadge from '@/components/AlertBadge';
import { formatDate } from '@/utils/format';

const statsConfig = [
  { key: 'expired', label: '已过期', icon: XCircle, color: 'from-red-500 to-red-600' },
  { key: 'urgent', label: '紧急 (3天内)', icon: AlertOctagon, color: 'from-orange-500 to-orange-600' },
  { key: 'warning', label: '临期预警 (7天内)', icon: AlertTriangle, color: 'from-amber-500 to-amber-600' },
  { key: 'normal', label: '正常', icon: CheckCircle, color: 'from-emerald-500 to-emerald-600' },
] as const;

export default function Dashboard() {
  const [data, setData] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  async function load() {
    try {
      setError(null);
      const result = await api.dashboard();
      setData(result);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }

  async function handleRefresh() {
    setRefreshing(true);
    try {
      await api.refreshAlerts();
      await load();
    } finally {
      setRefreshing(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  const total = data ? data.normal + data.warning + data.urgent + data.expired : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-gray-900">仪表盘</h1>
          <p className="text-sm text-gray-500 mt-0.5">总库存 <span className="font-semibold text-gray-700">{total}</span> 个 SKU</p>
        </div>
        <button
          onClick={handleRefresh}
          disabled={refreshing}
          className="btn-secondary self-start sm:self-auto"
        >
          <RefreshCw className={`w-4 h-4 mr-1.5 ${refreshing ? 'animate-spin' : ''}`} />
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
              const value = data ? data[cfg.key] : 0;
              return (
                <div
                  key={cfg.key}
                  className={`relative overflow-hidden rounded-xl p-4 md:p-5 text-white bg-gradient-to-br ${cfg.color} shadow-md`}
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="text-xs md:text-sm opacity-90">{cfg.label}</p>
                      <p className="text-3xl md:text-4xl font-bold mt-1">{value}</p>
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
                <h2 className="text-lg font-semibold text-gray-900">今日优先发放清单</h2>
                <p className="text-sm text-gray-500 mt-0.5">按紧急程度排序，优先处理临期食品</p>
              </div>
              <Link to="/inventory" className="text-sm text-brand-600 hover:text-brand-700 inline-flex items-center">
                查看全部 <ChevronRight className="w-4 h-4 ml-0.5" />
              </Link>
            </div>

            {data?.priorityList.length === 0 ? (
              <div className="py-12 text-center text-gray-400">
                <Package className="w-12 h-12 mx-auto mb-2 opacity-50" />
                <p>太棒了！暂无临期或过期食品</p>
              </div>
            ) : (
              <div className="overflow-x-auto -mx-5 md:-mx-6">
                <table className="min-w-full">
                  <thead>
                    <tr className="text-left text-xs text-gray-500 border-b border-gray-100">
                      <th className="px-5 md:px-6 py-2.5 font-medium">品名</th>
                      <th className="px-5 md:px-6 py-2.5 font-medium">状态</th>
                      <th className="px-5 md:px-6 py-2.5 font-medium">剩余天数</th>
                      <th className="px-5 md:px-6 py-2.5 font-medium">数量</th>
                      <th className="px-5 md:px-6 py-2.5 font-medium">保质期</th>
                      <th className="px-5 md:px-6 py-2.5 font-medium">货架</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50">
                    {data?.priorityList.map((item: FoodItem) => (
                      <tr key={item.id} className="hover:bg-gray-50/60 transition">
                        <td className="px-5 md:px-6 py-3">
                          <span className="font-medium text-gray-900">{item.name}</span>
                        </td>
                        <td className="px-5 md:px-6 py-3">
                          <AlertBadge level={item.alertLevel} />
                        </td>
                        <td className="px-5 md:px-6 py-3">
                          <span className={item.daysRemaining <= 0 ? 'font-semibold text-red-600' : 'text-gray-700'}>
                            {item.daysRemaining > 0 ? `${item.daysRemaining} 天` : `过期 ${Math.abs(item.daysRemaining)} 天`}
                          </span>
                        </td>
                        <td className="px-5 md:px-6 py-3 text-gray-700">{item.quantity}</td>
                        <td className="px-5 md:px-6 py-3 text-gray-600">{formatDate(item.expiryDate)}</td>
                        <td className="px-5 md:px-6 py-3">
                          <span className="inline-block px-2 py-0.5 rounded bg-gray-100 text-gray-600 text-xs font-mono">
                            {item.shelfNumber}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
