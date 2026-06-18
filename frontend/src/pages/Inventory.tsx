import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpDown, Filter, PackagePlus, Package } from 'lucide-react';
import { api } from '@/utils/api';
import type { FoodItem, AlertLevel } from '@/types';
import AlertBadge from '@/components/AlertBadge';
import { formatDate } from '@/utils/format';

type SortField = 'daysRemaining' | 'expiryDate' | 'name' | 'createdAt';
type SortOrder = 'asc' | 'desc';

const FILTER_OPTIONS: { value: AlertLevel | 'all'; label: string }[] = [
  { value: 'all', label: '全部' },
  { value: 'expired', label: '已过期' },
  { value: 'urgent', label: '紧急' },
  { value: 'warning', label: '临期' },
  { value: 'normal', label: '正常' },
];

const SORT_OPTIONS: { value: SortField; label: string }[] = [
  { value: 'daysRemaining', label: '剩余天数' },
  { value: 'expiryDate', label: '保质期' },
  { value: 'name', label: '品名' },
  { value: 'createdAt', label: '入库时间' },
];

export default function Inventory() {
  const [items, setItems] = useState<FoodItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<AlertLevel | 'all'>('all');
  const [sortBy, setSortBy] = useState<SortField>('daysRemaining');
  const [sortOrder, setSortOrder] = useState<SortOrder>('asc');

  const load = useCallback(async () => {
    try {
      setError(null);
      const params: any = { sortBy, sortOrder };
      if (filter !== 'all') params.alertLevel = filter;
      const result = await api.listInventory(params);
      setItems(result);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, [filter, sortBy, sortOrder]);

  useEffect(() => {
    load();
  }, [load]);

  function toggleSortOrder() {
    setSortOrder((o) => (o === 'asc' ? 'desc' : 'asc'));
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-gray-900">库存列表</h1>
          <p className="text-sm text-gray-500 mt-0.5">
            共 <span className="font-semibold text-gray-700">{items.length}</span> 条记录
          </p>
        </div>
        <Link to="/stock-in" className="btn-primary self-start sm:self-auto">
          <PackagePlus className="w-4 h-4 mr-1.5" />
          新增入库
        </Link>
      </div>

      <div className="card p-4">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3">
          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-gray-500" />
            <span className="text-sm text-gray-600">预警级别：</span>
            <div className="flex flex-wrap gap-1.5">
              {FILTER_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  onClick={() => setFilter(opt.value)}
                  className={`px-3 py-1 rounded-full text-xs font-medium transition ${
                    filter === opt.value
                      ? 'bg-brand-500 text-white'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
          <div className="flex items-center gap-2 sm:ml-auto">
            <span className="text-sm text-gray-600">排序：</span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortField)}
              className="input !py-1 !w-auto text-sm"
            >
              {SORT_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
            <button onClick={toggleSortOrder} className="btn-secondary !py-1 !px-2" title="切换升序/降序">
              <ArrowUpDown className={`w-4 h-4 transition-transform ${sortOrder === 'desc' ? 'rotate-180' : ''}`} />
            </button>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="py-16 text-center text-gray-500">加载中...</div>
      ) : error ? (
        <div className="p-6 bg-red-50 border border-red-200 rounded-xl text-red-700">加载失败：{error}</div>
      ) : items.length === 0 ? (
        <div className="card p-12 text-center text-gray-400">
          <Package className="w-12 h-12 mx-auto mb-2 opacity-50" />
          <p>暂无数据</p>
          <Link to="/stock-in" className="btn-primary mt-4 inline-flex">
            <PackagePlus className="w-4 h-4 mr-1.5" />
            立即入库
          </Link>
        </div>
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full">
              <thead className="bg-gray-50 border-b border-gray-100">
                <tr className="text-left text-xs text-gray-500">
                  <th className="px-5 py-3 font-medium">品名</th>
                  <th className="px-5 py-3 font-medium">预警状态</th>
                  <th className="px-5 py-3 font-medium">剩余天数</th>
                  <th className="px-5 py-3 font-medium">数量</th>
                  <th className="px-5 py-3 font-medium">保质期至</th>
                  <th className="px-5 py-3 font-medium">货架号</th>
                  <th className="px-5 py-3 font-medium">入库时间</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {items.map((item, idx) => (
                  <tr key={item.id} className={`hover:bg-gray-50/60 transition ${idx % 2 ? 'bg-gray-50/30' : ''}`}>
                    <td className="px-5 py-3.5">
                      <span className="font-medium text-gray-900">{item.name}</span>
                    </td>
                    <td className="px-5 py-3.5">
                      <AlertBadge level={item.alertLevel} />
                    </td>
                    <td className="px-5 py-3.5">
                      <span className={item.daysRemaining <= 0 ? 'font-semibold text-red-600' : 'text-gray-700'}>
                        {item.daysRemaining > 0 ? `${item.daysRemaining} 天` : `过期 ${Math.abs(item.daysRemaining)} 天`}
                      </span>
                    </td>
                    <td className="px-5 py-3.5">
                      <span className={`font-semibold ${item.quantity <= 5 ? 'text-orange-600' : 'text-gray-900'}`}>
                        {item.quantity}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-gray-600">{formatDate(item.expiryDate)}</td>
                    <td className="px-5 py-3.5">
                      <span className="inline-block px-2 py-0.5 rounded bg-gray-100 text-gray-600 text-xs font-mono">
                        {item.shelfNumber}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-gray-500 text-sm">{formatDate(item.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
