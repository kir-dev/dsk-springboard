import { type UrlValues, useUrlState } from '@/hooks/useUrlState';
import type { EquipmentFilter, EquipmentSort } from './useEquipment';

const SORTS: readonly EquipmentSort[] = ['NAME_ASC', 'NAME_DESC'];

export const equipmentFilterOf = (url: UrlValues): EquipmentFilter => ({
  q: url.get('q'),
  sportId: url.get('sport'),
  sort: url.oneOf('sort', SORTS) ?? 'NAME_ASC',
  page: url.page,
});

/** The filter bar and the pager of an equipment list, stored in the URL. */
export function useEquipmentFilter() {
  const url = useUrlState();
  const filter = equipmentFilterOf(url);

  const change = ({ q, sportId, sort }: Partial<Omit<EquipmentFilter, 'page'>>) =>
    url.update(
      {
        ...(q !== undefined && { q }),
        ...(sportId !== undefined && { sport: sportId }),
        ...(sort !== undefined && { sort: sort === 'NAME_ASC' ? null : sort }),
      },
      // The list follows the typing, the back button should not go through it letter by letter.
      { replace: q !== undefined },
    );

  return { filter, change, setPage: url.setPage };
}
