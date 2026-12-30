import { SearchForm } from '@/components/SearchForm';
import { Select } from '@/components/Select';
import { useAllRentings } from '@/features/renting/hooks/useRentings';
import { useUrlState } from '@/hooks/useUrlState';
import { ListPanel } from '../components/ListPanel';
import { ManagedRentingRow } from '../components/ManagedRentingRow';
import { RENTING_STATES, rentingFilterOf, rentingStateOf } from '../utils/filters';

export function RentingsPage() {
  const url = useUrlState();
  const filter = rentingFilterOf(url);
  const rentings = useAllRentings(filter);

  return (
    <ListPanel
      title="Bérlések"
      boxed
      filters={
        <>
          <Select
            aria-label="Állapot"
            value={rentingStateOf(url) ?? ''}
            options={[
              { value: '', label: 'Minden állapot' },
              ...Object.entries(RENTING_STATES).map(([value, { label }]) => ({ value, label })),
            ]}
            onChange={(status) => url.update({ status })}
          />
          <SearchForm
            label="Név vagy e-mail-cím"
            value={filter.q}
            onSearch={(next) => url.update({ q: next })}
            className="min-w-56 flex-1"
          />
        </>
      }
      query={rentings}
      onPageChange={url.setPage}
      renderItem={(item) => <ManagedRentingRow key={item.renting.id} item={item} />}
    />
  );
}
