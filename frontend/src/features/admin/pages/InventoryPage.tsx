import { Pencil, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import type { Equipment } from '@/api/types';
import { ConfirmButton } from '@/components/ConfirmButton';
import { Button } from '@/components/ui/button';
import { EquipmentImage } from '@/features/equipment/components/EquipmentImage';
import { EquipmentToolbar } from '@/features/equipment/components/EquipmentToolbar';
import { useDeleteEquipment, useEquipmentSearch } from '@/features/equipment/hooks/useEquipment';
import { useEquipmentFilter } from '@/features/equipment/hooks/useEquipmentFilter';
import { useSports } from '@/features/equipment/hooks/useSports';
import { EquipmentDialog } from '../components/EquipmentDialog';
import { ListPanel } from '../components/ListPanel';
import { SportsPanel } from '../components/SportsPanel';

export function InventoryPage() {
  const { filter, change, setPage } = useEquipmentFilter();
  const equipment = useEquipmentSearch(filter);
  const sports = useSports();
  const deleteEquipment = useDeleteEquipment();
  const [edited, setEdited] = useState<Equipment | 'new' | null>(null);

  return (
    <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <ListPanel
        title="Sportszerek"
        action={
          <Button onClick={() => setEdited('new')} disabled={!sports.data?.length}>
            <Plus aria-hidden />
            Új sportszer
          </Button>
        }
        filters={
          <div className="w-full">
            <EquipmentToolbar filter={filter} onChange={change} />
          </div>
        }
        query={equipment}
        onPageChange={setPage}
        renderItem={(item) => (
          <li key={item.id} className="flex items-center gap-3 py-2.5">
            <EquipmentImage src={item.thumbnailUrl} className="size-14 shrink-0 rounded-md border" />
            <div className="min-w-0 flex-1">
              <p className="font-semibold break-words">{item.name}</p>
              <p className="text-muted-foreground text-sm">
                {item.sport.name} · {item.count} db
              </p>
            </div>
            <Button variant="ghost" size="icon" aria-label={`${item.name} szerkesztése`} onClick={() => setEdited(item)}>
              <Pencil aria-hidden />
            </Button>
            <ConfirmButton
              variant="ghost"
              size="icon"
              aria-label={`${item.name} törlése`}
              question={`Törlöd ezt a sportszert: ${item.name}?`}
              explanation="Eltűnik a listából, a régi bérlésekben megmarad. Amíg élő bérlés van rá, nem törölhető."
              confirmLabel="Sportszer törlése"
              onConfirm={() => deleteEquipment.mutateAsync(item.id)}
            >
              <Trash2 aria-hidden />
            </ConfirmButton>
          </li>
        )}
      />
      <SportsPanel />
      {edited && (
        <EquipmentDialog
          equipment={edited === 'new' ? null : edited}
          sports={sports.data ?? []}
          onClose={() => setEdited(null)}
        />
      )}
    </div>
  );
}
