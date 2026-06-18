import { useState } from 'react';
import { ChevronDown, ChevronUp, Info, ShoppingBag } from 'lucide-react';
import type { FoodItem } from '@/types';
import AlertBadge from './AlertBadge';
import { formatDate } from '@/utils/format';
import PickupForm from './PickupForm';

interface PriorityRowProps {
  item: FoodItem;
  onPickup: (itemId: number, data: { quantity: number; volunteerName: string }) => Promise<void>;
  onOpenDetail: (item: FoodItem) => void;
  submittingId: number | null;
}

export default function PriorityRow({ item, onPickup, onOpenDetail, submittingId }: PriorityRowProps) {
  const [expanded, setExpanded] = useState(false);
  const isSubmitting = submittingId === item.id;

  async function handlePickup(data: { quantity: number; volunteerName: string }) {
    await onPickup(item.id, data);
    setExpanded(false);
  }

  return (
    <>
      <tr className={`hover:bg-gray-50/60 transition ${expanded ? 'bg-emerald-50/40' : ''}`}>
        <td className="px-4 md:px-6 py-3">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => setExpanded((v) => !v)}
              className="md:hidden w-7 h-7 rounded-md border border-gray-200 bg-white flex items-center justify-center text-gray-500 hover:bg-gray-50 flex-shrink-0"
              aria-label={expanded ? '收起' : '展开'}
            >
              {expanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={() => setExpanded((v) => !v)}
              className="hidden md:flex w-7 h-7 rounded-md border border-gray-200 bg-white items-center justify-center text-gray-500 hover:bg-gray-50 flex-shrink-0"
              aria-label={expanded ? '收起' : '展开'}
            >
              {expanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>
            <span className="font-medium text-gray-900 truncate">{item.name}</span>
          </div>
        </td>
        <td className="px-4 md:px-6 py-3 hidden md:table-cell">
          <AlertBadge level={item.alertLevel} />
        </td>
        <td className="px-4 md:px-6 py-3">
          <span className={item.daysRemaining <= 0 ? 'font-semibold text-red-600' : 'text-gray-700'}>
            {item.daysRemaining > 0 ? `${item.daysRemaining} 天` : `过期 ${Math.abs(item.daysRemaining)} 天`}
          </span>
        </td>
        <td className="px-4 md:px-6 py-3">
          <span className={`font-semibold ${item.quantity <= 5 ? 'text-orange-600' : 'text-gray-900'}`}>
            {item.quantity}
          </span>
        </td>
        <td className="px-4 md:px-6 py-3 hidden md:table-cell text-gray-600">{formatDate(item.expiryDate)}</td>
        <td className="px-4 md:px-6 py-3 hidden md:table-cell">
          <span className="inline-block px-2 py-0.5 rounded bg-gray-100 text-gray-600 text-xs font-mono">
            {item.shelfNumber}
          </span>
        </td>
        <td className="px-4 md:px-6 py-3">
          <div className="flex items-center gap-1.5 justify-end">
            <button
              type="button"
              onClick={() => onOpenDetail(item)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-sm text-gray-600 hover:bg-gray-100 border border-gray-200 transition"
              title="详情"
            >
              <Info className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">详情</span>
            </button>
            <button
              type="button"
              onClick={() => setExpanded((v) => !v)}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-sm transition border ${
                expanded
                  ? 'bg-brand-500 text-white border-brand-500'
                  : 'bg-white text-brand-700 border-brand-200 hover:bg-brand-50'
              }`}
              disabled={isSubmitting || item.quantity === 0}
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{expanded ? '收起' : '发放'}</span>
              <span className="sm:hidden">{expanded ? '收' : '发'}</span>
            </button>
          </div>
        </td>
      </tr>

      {expanded && (
        <tr className="bg-emerald-50/30 border-t border-emerald-100/60">
          <td colSpan={7} className="px-4 md:px-6 py-4 md:py-5">
            <div className="md:hidden">
              <div className="flex flex-wrap gap-2 mb-3 text-sm">
                <AlertBadge level={item.alertLevel} />
                <span className="text-gray-500">
                  货架：<span className="font-mono text-xs bg-white px-2 py-0.5 rounded border border-gray-200">{item.shelfNumber}</span>
                </span>
                <span className="text-gray-500">
                  保质期：{formatDate(item.expiryDate)}
                </span>
              </div>
              <div className="bg-white rounded-lg p-3 border border-gray-200">
                <PickupForm
                  item={item}
                  onSubmit={handlePickup}
                  submitting={isSubmitting}
                  compact
                  showItemInfo={false}
                />
              </div>
            </div>
            <div className="hidden md:block max-w-md">
              <PickupForm
                item={item}
                onSubmit={handlePickup}
                submitting={isSubmitting}
                compact
                showItemInfo={false}
              />
            </div>
          </td>
        </tr>
      )}
    </>
  );
}
