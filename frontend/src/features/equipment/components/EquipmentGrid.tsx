import type { UseQueryResult } from '@tanstack/react-query';
import { cn } from 'cn';
import { type ReactNode, useState } from 'react';
import type { Equipment, Page } from '@/api/types';
import { Pagination } from '@/components/Pagination';
import { Message, QueryView } from '@/components/states';
import { EquipmentDetails } from './EquipmentDetails';

interface Props {
  query: UseQueryResult<Page<Equipment>>;
  onPageChange: (page: number) => void;
  renderCard: (equipment: Equipment, open: () => void) => ReactNode;
  className?: string;
}

/** One page of equipment as cards, with the pager and the details. */
export function EquipmentGrid({ query, onPageChange, renderCard, className }: Props) {
  const [opened, setOpened] = useState<Equipment | null>(null);
  return (
    <QueryView query={query}>
      {(page) => (
        <div aria-busy={query.isPlaceholderData}>
          {page.items.length === 0 ? (
            <div className="panel">
              <Message title="Nincs találat">Próbálj másik nevet vagy sportot.</Message>
            </div>
          ) : (
            <ul className={cn('grid grid-cols-2 gap-3 sm:gap-4', className)}>
              {page.items.map((equipment) => renderCard(equipment, () => setOpened(equipment)))}
            </ul>
          )}
          <Pagination page={page} onChange={onPageChange} />
          <EquipmentDetails equipment={opened} onClose={() => setOpened(null)} />
        </div>
      )}
    </QueryView>
  );
}
