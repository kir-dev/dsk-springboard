import { keepPreviousData, queryOptions, useQuery } from '@tanstack/react-query';
import { api, unwrap } from '@/api/client';
import type { EventCategory } from '@/api/types';
import type { Day } from '@/lib/time';

export interface EventLogFilter {
  from: Day | null;
  /** This day is still included. */
  to: Day | null;
  /** Name or e-mail address. The server only accepts it from managers, just like the categories. */
  q: string;
  categories: EventCategory[];
}

export const NO_FILTER: EventLogFilter = { from: null, to: null, q: '', categories: [] };

const PAGE_SIZE = 8;

export const eventLogQuery = ({ from, to, q, categories }: EventLogFilter, page: number) =>
  queryOptions({
    queryKey: ['logs', { from, to, q, categories, page }],
    queryFn: () =>
      unwrap(
        api.GET('/api/logs', {
          params: {
            query: {
              from: from ?? undefined,
              to: to ?? undefined,
              q: q || undefined,
              category: categories,
              page,
              size: PAGE_SIZE,
            },
          },
        }),
      ),
    placeholderData: keepPreviousData,
  });

export const useEventLog = (...args: Parameters<typeof eventLogQuery>) => useQuery(eventLogQuery(...args));
