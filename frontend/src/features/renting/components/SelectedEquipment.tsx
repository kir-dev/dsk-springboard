import { X } from 'lucide-react';
import type { ReactNode } from 'react';
import type { Equipment } from '@/api/types';
import { EquipmentImage } from '@/features/equipment/components/EquipmentImage';
import { Button } from '@/components/ui/button';
import { Stock } from './RentingControls';

interface Props {
  equipment: Equipment;
  controls: ReactNode;
  onDismiss: () => void;
}

/** The equipment whose "Bérlés" button brought the user here, so it does not have to be found again. */
export function SelectedEquipment({ equipment, controls, onDismiss }: Props) {
  return (
    <section aria-label="Kiválasztott sportszer" className="panel ring-primary flex items-center gap-3 p-3 ring-2">
      <EquipmentImage src={equipment.thumbnailUrl} className="size-16 shrink-0 rounded-md border" />
      <div className="min-w-0 flex-1">
        <h2 className="font-bold">{equipment.name}</h2>
        <p className="text-sm">
          <Stock equipment={equipment} />
        </p>
      </div>
      {controls}
      <Button variant="ghost" size="icon-sm" aria-label="Kiválasztás megszüntetése" onClick={onDismiss}>
        <X aria-hidden />
      </Button>
    </section>
  );
}
