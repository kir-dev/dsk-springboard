import type { Equipment } from '@/api/types';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { EquipmentImage } from './EquipmentImage';

/** Opens over the list, so the filters and the scroll position stay. */
export function EquipmentDetails({ equipment, onClose }: { equipment: Equipment | null; onClose: () => void }) {
  return (
    <Dialog open={equipment !== null} onOpenChange={(open) => !open && onClose()}>
      {equipment && (
        <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-xl">
          <DialogHeader className="text-left">
            <DialogTitle className="pr-6 text-xl">{equipment.name}</DialogTitle>
            <DialogDescription>
              {equipment.sport.name} · összesen {equipment.count} db
            </DialogDescription>
          </DialogHeader>
          <EquipmentImage src={equipment.imageUrl} lazy={false} className="aspect-4/3 w-full rounded-lg border" />
          {equipment.description && (
            <p className="leading-relaxed break-words whitespace-pre-line">{equipment.description}</p>
          )}
        </DialogContent>
      )}
    </Dialog>
  );
}
