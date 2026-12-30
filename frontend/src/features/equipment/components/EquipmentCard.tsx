import { cn } from 'cn';
import type { ReactNode } from 'react';
import type { Equipment } from '@/api/types';
import { EquipmentImage } from './EquipmentImage';

interface Props {
  equipment: Equipment;
  onOpen: () => void;
  /** How many pieces there are, or how many of them are free. */
  stock: ReactNode;
  action: ReactNode;
  highlighted?: boolean;
}

export function EquipmentCard({ equipment, onOpen, stock, action, highlighted }: Props) {
  return (
    <li className={cn('panel hover:border-input relative flex flex-col overflow-hidden', highlighted && 'ring-primary ring-2')}>
      <EquipmentImage src={equipment.thumbnailUrl} className="aspect-4/3 w-full border-b" />
      <div className="flex flex-1 flex-col gap-3 p-3.5">
        <div>
          <p className="text-muted-foreground text-xs">{equipment.sport.name}</p>
          <h3 className="leading-snug font-bold">
            <button
              type="button"
              onClick={onOpen}
              // The whole image and text can be clicked, only the action below is above this layer.
              className="focus-visible:after:ring-ring rounded-sm text-left outline-none after:absolute after:inset-0 after:rounded-xl focus-visible:after:ring-3"
            >
              {equipment.name}
            </button>
          </h3>
        </div>
        <div className="mt-auto flex min-h-10 flex-wrap items-center justify-between gap-2">
          <div className="text-sm">{stock}</div>
          <div className="relative">{action}</div>
        </div>
      </div>
    </li>
  );
}
