import { CalendarDays, Clock, Package, LayoutGrid, Tag, History, ShoppingBag } from 'lucide-react';
import type { FoodItem, PickupRecord } from '@/types';
import AlertBadge from './AlertBadge';
import SlidePanel from './SlidePanel';
import { formatDate, formatDateTime } from '@/utils/format';

interface ItemDetailPanelProps {
  item: FoodItem | null;
  pickupRecords: PickupRecord[];
  onClose: () => void;
}

export default function ItemDetailPanel({ item, pickupRecords, onClose }: ItemDetailPanelProps) {
  if (!item) return null;

  const itemRecords = pickupRecords
    .filter((r) => r.foodItemId === item.id)
    .slice(0, 3);

  return (
    <SlidePanel
      open={!!item}
      onClose={onClose}
      title={item.name}
      subtitle={`货架 ${item.shelfNumber}`}
    >
      <div className="p-5 space-y-6">
        <section className="space-y-3">
          <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-wider">库存状态</h4>
          <div className="flex items-center gap-2">
            <AlertBadge level={item.alertLevel} />
            <div className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-sm font-medium ${
              item.quantity <= 5 ? 'bg-orange-50 text-orange-700' : 'bg-gray-100 text-gray-700'
            }`}>
              <Package className="w-3.5 h-3.5" />
              剩余 {item.quantity}
            </div>
          </div>
        </section>

        <section className="space-y-3">
          <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-wider">详细信息</h4>
          <div className="card divide-y divide-gray-50">
            <InfoRow icon={Tag} label="品名" value={item.name} />
            <InfoRow icon={CalendarDays} label="保质期至" value={formatDate(item.expiryDate)} />
            <InfoRow
              icon={Clock}
              label="剩余天数"
              value={
                item.daysRemaining > 0
                  ? `${item.daysRemaining} 天`
                  : `已过期 ${Math.abs(item.daysRemaining)} 天`
              }
              valueClass={item.daysRemaining <= 0 ? 'text-red-600 font-semibold' : ''}
            />
            <InfoRow
              icon={LayoutGrid}
              label="货架号"
              value={item.shelfNumber}
              valueClass="font-mono"
            />
            <InfoRow
              icon={Package}
              label="当前库存"
              value={`${item.quantity}`}
              valueClass={item.quantity <= 5 ? 'text-orange-600 font-semibold' : 'font-semibold'}
            />
            <InfoRow icon={CalendarDays} label="入库时间" value={formatDate(item.createdAt)} />
          </div>
        </section>

        <section className="space-y-3">
          <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-wider">最近领取记录</h4>
          {itemRecords.length === 0 ? (
            <div className="card p-6 text-center text-gray-400">
              <History className="w-8 h-8 mx-auto mb-1 opacity-40" />
              <p className="text-sm">暂无领取记录</p>
            </div>
          ) : (
            <div className="card divide-y divide-gray-50">
              {itemRecords.map((r) => (
                <div key={r.id} className="p-3.5 flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <ShoppingBag className="w-3.5 h-3.5 text-brand-600" />
                      <span className="text-sm font-medium text-gray-800">{r.volunteerName}</span>
                    </div>
                    <p className="text-xs text-gray-400 mt-0.5">{formatDateTime(r.createdAt)}</p>
                  </div>
                  <span className="text-sm font-semibold text-brand-600 flex-shrink-0">-{r.quantity}</span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </SlidePanel>
  );
}

function InfoRow({
  icon: Icon,
  label,
  value,
  valueClass = '',
}: {
  icon: any;
  label: string;
  value: string;
  valueClass?: string;
}) {
  return (
    <div className="flex items-center gap-3 px-4 py-3 text-sm">
      <div className="w-8 h-8 rounded-lg bg-gray-50 flex items-center justify-center flex-shrink-0">
        <Icon className="w-4 h-4 text-gray-500" />
      </div>
      <span className="text-gray-500 flex-shrink-0">{label}</span>
      <span className={`ml-auto text-gray-900 truncate ${valueClass}`}>{value}</span>
    </div>
  );
}
