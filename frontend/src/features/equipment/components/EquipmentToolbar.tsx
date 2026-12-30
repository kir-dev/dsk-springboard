import { SearchForm } from '@/components/SearchForm';
import { type Option, Select } from '@/components/Select';
import type { EquipmentFilter, EquipmentSort } from '../hooks/useEquipment';
import { useSports } from '../hooks/useSports';

const SORTS: Option<EquipmentSort>[] = [
  { value: 'NAME_ASC', label: 'ABC sorrendben' },
  { value: 'NAME_DESC', label: 'Fordított ABC sorrendben' },
];

interface Props {
  filter: EquipmentFilter;
  onChange: (changes: Partial<Omit<EquipmentFilter, 'page'>>) => void;
}

export function EquipmentToolbar({ filter, onChange }: Props) {
  const sports = useSports();
  return (
    <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
      <SearchForm
        live
        label="Keresés név szerint"
        value={filter.q}
        onSearch={(q) => onChange({ q })}
        className="col-span-2 sm:min-w-64 sm:flex-1"
      />
      <Select
        aria-label="Sport"
        columns={2}
        value={filter.sportId}
        options={[
          { value: '', label: 'Minden sport' },
          ...(sports.data ?? []).map(({ id, name }) => ({ value: id, label: name })),
        ]}
        onChange={(sportId) => onChange({ sportId })}
      />
      <Select aria-label="Sorrend" value={filter.sort} options={SORTS} onChange={(sort) => onChange({ sort })} />
    </div>
  );
}
