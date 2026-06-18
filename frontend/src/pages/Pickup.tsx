import { useEffect, useState } from 'react';
import { ShoppingBag, CheckCircle, AlertCircle, Minus, Plus, Package } from 'lucide-react';
import { api } from '@/utils/api';
import type { FoodItem, PickupRecord as PickupRecordType } from '@/types';
import AlertBadge from '@/components/AlertBadge';
import { formatDate, formatDateTime } from '@/utils/format';

export default function Pickup() {
  const [items, setItems] = useState<FoodItem[]>([]);
  const [records, setRecords] = useState<PickupRecordType[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedId, setSelectedId] = useState<number | ''>('');
  const [quantity, setQuantity] = useState(1);
  const [volunteerName, setVolunteerName] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState<string | null>(null);

  const selectedItem = items.find((i) => i.id === selectedId);

  async function load() {
    try {
      const [inv, rec] = await Promise.all([api.listInventory(), api.listPickupRecords()]);
      setItems(inv);
      setRecords(rec);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  useEffect(() => {
    if (selectedItem && quantity > selectedItem.quantity) {
      setQuantity(selectedItem.quantity);
    }
  }, [selectedId, selectedItem, quantity]);

  function validate(): boolean {
    const e: Record<string, string> = {};
    if (!selectedId) e.foodItemId = '请选择食品';
    if (!quantity || quantity < 1) e.quantity = '领取数量必须大于 0';
    if (selectedItem && quantity > selectedItem.quantity) {
      e.quantity = `不能超过剩余数量 ${selectedItem.quantity}`;
    }
    if (!volunteerName.trim()) e.volunteerName = '请输入志愿者姓名';
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!validate() || typeof selectedId !== 'number') return;
    setSubmitting(true);
    setErrors({});
    try {
      const result = await api.pickup(selectedId, {
        quantity: Number(quantity),
        volunteerName: volunteerName.trim(),
      });
      const itemName = selectedItem?.name || '';
      setSuccess(
        result.isArchived
          ? `${itemName} 已全部领取完毕并自动归档`
          : `领取成功，剩余 ${result.remainingQuantity}`,
      );
      setSelectedId('');
      setQuantity(1);
      setVolunteerName('');
      setTimeout(() => setSuccess(null), 4000);
      await load();
    } catch (err) {
      setErrors({ submit: (err as Error).message });
    } finally {
      setSubmitting(false);
    }
  }

  function adjustQty(delta: number) {
    setQuantity((q) => {
      const max = selectedItem?.quantity ?? 9999;
      return Math.max(1, Math.min(max, q + delta));
    });
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
      <div className="lg:col-span-3 space-y-5">
        <div>
          <h1 className="text-xl font-bold text-gray-900">领取登记</h1>
          <p className="text-sm text-gray-500 mt-0.5">登记志愿者领取食品，扣减库存</p>
        </div>

        <form onSubmit={handleSubmit} className="card p-6 space-y-5">
          {errors.submit && (
            <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              {errors.submit}
            </div>
          )}
          {success && (
            <div className="flex items-center gap-2 p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-emerald-700 text-sm">
              <CheckCircle className="w-4 h-4 flex-shrink-0" />
              {success}
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">
              选择食品 <span className="text-red-500">*</span>
            </label>
            {loading ? (
              <div className="input bg-gray-50 text-gray-400">加载中...</div>
            ) : items.length === 0 ? (
              <div className="p-3 bg-gray-50 border border-dashed border-gray-300 rounded-lg text-sm text-gray-500 flex items-center gap-2">
                <Package className="w-4 h-4" />
                暂无可领取的库存
              </div>
            ) : (
              <select
                value={selectedId}
                onChange={(e) => {
                  setSelectedId(e.target.value ? Number(e.target.value) : '');
                  setQuantity(1);
                }}
                className={`input ${errors.foodItemId ? 'border-red-400' : ''}`}
              >
                <option value="">-- 请选择 --</option>
                {items.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}（剩余 {item.quantity}） · 货架 {item.shelfNumber}
                  </option>
                ))}
              </select>
            )}
            {errors.foodItemId && <p className="mt-1 text-xs text-red-600">{errors.foodItemId}</p>}
          </div>

          {selectedItem && (
            <div className="p-3 bg-gray-50 rounded-lg border border-gray-200 space-y-1.5 text-sm">
              <div className="flex justify-between items-center">
                <span className="text-gray-500">当前状态</span>
                <AlertBadge level={selectedItem.alertLevel} />
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">剩余数量</span>
                <span className="font-semibold text-gray-900">{selectedItem.quantity}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">保质期至</span>
                <span className="text-gray-700">{formatDate(selectedItem.expiryDate)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">剩余天数</span>
                <span className={selectedItem.daysRemaining <= 0 ? 'font-semibold text-red-600' : 'text-gray-700'}>
                  {selectedItem.daysRemaining > 0 ? `${selectedItem.daysRemaining} 天` : `过期 ${Math.abs(selectedItem.daysRemaining)} 天`}
                </span>
              </div>
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">
              领取数量 <span className="text-red-500">*</span>
            </label>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => adjustQty(-1)}
                disabled={!selectedItem || quantity <= 1}
                className="w-9 h-9 rounded-lg border border-gray-300 bg-white text-gray-600 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
              >
                <Minus className="w-4 h-4" />
              </button>
              <input
                type="number"
                min={1}
                max={selectedItem?.quantity || undefined}
                value={quantity}
                onChange={(e) => setQuantity(Number(e.target.value))}
                className={`input w-28 text-center !px-2 ${errors.quantity ? 'border-red-400' : ''}`}
              />
              <button
                type="button"
                onClick={() => adjustQty(1)}
                disabled={!selectedItem || (selectedItem && quantity >= selectedItem.quantity)}
                className="w-9 h-9 rounded-lg border border-gray-300 bg-white text-gray-600 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
              >
                <Plus className="w-4 h-4" />
              </button>
              {selectedItem && (
                <button
                  type="button"
                  onClick={() => setQuantity(selectedItem.quantity)}
                  className="text-xs text-brand-600 hover:text-brand-700 ml-2"
                >
                  全部领取
                </button>
              )}
            </div>
            {errors.quantity && <p className="mt-1 text-xs text-red-600">{errors.quantity}</p>}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">
              志愿者姓名 <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={volunteerName}
              onChange={(e) => setVolunteerName(e.target.value)}
              placeholder="请输入志愿者姓名"
              className={`input max-w-xs ${errors.volunteerName ? 'border-red-400' : ''}`}
            />
            {errors.volunteerName && <p className="mt-1 text-xs text-red-600">{errors.volunteerName}</p>}
          </div>

          <button type="submit" disabled={submitting || items.length === 0} className="btn-primary w-full">
            <ShoppingBag className="w-4 h-4 mr-1.5" />
            {submitting ? '登记中...' : '确认领取'}
          </button>
        </form>
      </div>

      <div className="lg:col-span-2 space-y-5">
        <div>
          <h2 className="text-lg font-semibold text-gray-900">最近领取记录</h2>
          <p className="text-sm text-gray-500 mt-0.5">显示最近 50 条</p>
        </div>
        <div className="card divide-y divide-gray-50 max-h-[600px] overflow-y-auto">
          {loading ? (
            <div className="p-6 text-center text-gray-400">加载中...</div>
          ) : records.length === 0 ? (
            <div className="p-8 text-center text-gray-400">
              <ShoppingBag className="w-10 h-10 mx-auto mb-2 opacity-50" />
              <p className="text-sm">暂无领取记录</p>
            </div>
          ) : (
            records.map((r) => (
              <div key={r.id} className="p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <p className="font-medium text-gray-900 truncate">{r.foodItemName}</p>
                    <p className="text-xs text-gray-500 mt-0.5">
                      志愿者：{r.volunteerName}
                    </p>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <p className="font-semibold text-brand-600">-{r.quantity}</p>
                    <p className="text-xs text-gray-400 mt-0.5">{formatDateTime(r.createdAt)}</p>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
