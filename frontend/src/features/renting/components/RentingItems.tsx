import type { Renting } from '@/api/types';
import { EquipmentImage } from '@/features/equipment/components/EquipmentImage';

export function RentingItems({ items }: { items: Renting['items'] }) {
  return (
    <ul className="flex flex-wrap gap-2">
      {items.map((item) => (
        <li key={item.equipmentId} className="bg-white flex items-center gap-2 rounded-md py-1 pr-3 pl-1 text-sm">
          <EquipmentImage src={item.thumbnailUrl} className="size-8 rounded" />
          {item.name}
          <span className="font-semibold tabular-nums">{item.count} db</span>
        </li>
      ))}
    </ul>
  );
}
