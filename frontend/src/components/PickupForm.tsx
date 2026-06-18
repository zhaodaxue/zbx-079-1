import { useEffect, useState } from 'react';
import { ShoppingBag, Minus, Plus, AlertCircle, CheckCircle } from 'lucide-react';
import type { FoodItem } from '@/types';
import AlertBadge from './AlertBadge';
import { formatDate } from '@/utils/format';

interface PickupFormProps {
  item: FoodItem;
  onSubmit: (data: { quantity: number; volunteerName: string }) => Promise<void>;
  submitting?: boolean;
  compact?: boolean;
  showItemInfo?: boolean;
}

export default function PickupForm({ item, onSubmit, submitting, compact = false, showItemInfo = true }: PickupFormProps) {
  const [quantity, setQuantity] = useState(1);
  const [volunteerName, setVolunteerName] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    setQuantity(1);
    setVolunteerName('');
    setErrors({});
    setSuccess(null);
  }, [item.id]);

  function adjustQty(delta: number) {
    setQuantity((q) => Math.max(1, Math.min(item.quantity, q + delta)));
  }

  function validate(): boolean {
    const e: Record<string, string> = {};
    if (!quantity || quantity < 1) e.quantity = '领取数量必须大于 0';
    if (quantity > item.quantity) e.quantity = `不能超过剩余数量 ${item.quantity}`;
    if (!volunteerName.trim()) e.volunteerName = '请输入志愿者姓名';
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!validate()) return;
    try {
      await onSubmit({ quantity: Number(quantity), volunteerName: volunteerName.trim() });
      setSuccess(quantity >= item.quantity ? '全部领取完毕' : `发放成功，剩余 ${item.quantity - quantity}`);
      setQuantity(1);
      setVolunteerName('');
      setErrors({});
      setTimeout(() => setSuccess(null), 2500);
    } catch (err) {
      setErrors({ submit: (err as Error).message });
    }
  }

  return (
    <form onSubmit={handleSubmit} className={compact ? 'space-y-3' : 'space-y-4'}>
      {errors.submit && (
        <div className="flex items-center gap-2 p-2.5 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          {errors.submit}
        </div>
      )}
      {success && (
        <div className="flex items-center gap-2 p-2.5 bg-emerald-50 border border-emerald-200 rounded-lg text-emerald-700 text-sm">
          <CheckCircle className="w-4 h-4 flex-shrink-0" />
          {success}
        </div>
      )}

      {showItemInfo && (
        <div className="p-3 bg-gray-50 rounded-lg border border-gray-200 space-y-1.5 text-sm">
          <div className="flex justify-between items-center">
            <span className="text-gray-500">状态</span>
            <AlertBadge level={item.alertLevel} />
          </div>
          <div className="flex justify-between">
            <span className="text-gray-500">剩余数量</span>
            <span className="font-semibold text-gray-900">{item.quantity}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-500">保质期至</span>
            <span className="text-gray-700">{formatDate(item.expiryDate)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-500">货架号</span>
            <span className="font-mono text-xs bg-white px-2 py-0.5 rounded border border-gray-200">
              {item.shelfNumber}
            </span>
          </div>
        </div>
      )}

      <div>
        <label htmlFor={`pickup-qty-${item.id}`} className={`block text-sm font-medium text-gray-700 mb-1.5 ${compact ? 'text-xs' : ''}`}>
          领取数量 <span className="text-red-500">*</span>
        </label>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => adjustQty(-1)}
            disabled={submitting || quantity <= 1}
            className="w-9 h-9 rounded-lg border border-gray-300 bg-white text-gray-600 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
            aria-label="减少数量"
          >
            <Minus className="w-4 h-4" />
          </button>
          <input
            id={`pickup-qty-${item.id}`}
            type="number"
            min={0}
            value={quantity}
            onChange={(e) => setQuantity(Number(e.target.value))}
            disabled={submitting}
            aria-label="领取数量"
            className={`input w-24 text-center !px-2 ${errors.quantity ? 'border-red-400' : ''}`}
          />
          <button
            type="button"
            onClick={() => adjustQty(1)}
            disabled={submitting || quantity >= item.quantity}
            className="w-9 h-9 rounded-lg border border-gray-300 bg-white text-gray-600 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
          >
            <Plus className="w-4 h-4" />
          </button>
          {item.quantity > 1 && (
            <button
              type="button"
              onClick={() => setQuantity(item.quantity)}
              disabled={submitting}
              className="text-xs text-brand-600 hover:text-brand-700 ml-1 disabled:opacity-50"
            >
              全部领取
            </button>
          )}
        </div>
        {errors.quantity && <p className="mt-1 text-xs text-red-600">{errors.quantity}</p>}
      </div>

      <div>
        <label htmlFor={`pickup-volunteer-${item.id}`} className={`block text-sm font-medium text-gray-700 mb-1.5 ${compact ? 'text-xs' : ''}`}>
          志愿者姓名 <span className="text-red-500">*</span>
        </label>
        <input
          id={`pickup-volunteer-${item.id}`}
          type="text"
          value={volunteerName}
          onChange={(e) => setVolunteerName(e.target.value)}
          placeholder="请输入志愿者姓名"
          disabled={submitting}
          aria-label="志愿者姓名"
          className={`input ${errors.volunteerName ? 'border-red-400' : ''}`}
        />
        {errors.volunteerName && <p className="mt-1 text-xs text-red-600">{errors.volunteerName}</p>}
      </div>

      <button
        type="submit"
        disabled={submitting || item.quantity === 0}
        className="btn-primary w-full"
      >
        <ShoppingBag className="w-4 h-4 mr-1.5" />
        {submitting ? '发放中...' : '确认发放'}
      </button>
    </form>
  );
}
