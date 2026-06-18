import Drawer from './Drawer';
import PickupForm from './PickupForm';
import type { FoodItem } from '@/types';

interface MobilePickupDrawerProps {
  item: FoodItem | null;
  open: boolean;
  onClose: () => void;
  onPickup: (itemId: number, data: { quantity: number; volunteerName: string }) => Promise<void>;
  submitting: boolean;
}

export default function MobilePickupDrawer({ item, open, onClose, onPickup, submitting }: MobilePickupDrawerProps) {
  if (!item) return null;

  const currentItem = item;

  async function handlePickup(data: { quantity: number; volunteerName: string }) {
    await onPickup(currentItem.id, data);
    onClose();
  }

  return (
    <Drawer open={open} onClose={onClose} title={`发放 · ${item.name}`}>
      <div className="p-4 pb-6">
        <PickupForm
          item={item}
          onSubmit={handlePickup}
          submitting={submitting}
          compact={false}
          showItemInfo
        />
      </div>
    </Drawer>
  );
}
