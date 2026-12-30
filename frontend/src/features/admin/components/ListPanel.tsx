import type { UseQueryResult } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import type { Page } from '@/api/types';
import { Pagination } from '@/components/Pagination';
import { Message, QueryView } from '@/components/states';

interface Props<T> {
  title: string;
  /** For example the button of a new item. */
  action?: ReactNode;
  filters?: ReactNode;
  query: UseQueryResult<Page<T>>;
  onPageChange: (page: number) => void;
  renderItem: (item: T) => ReactNode;
  /** For items with a lot of text, each of them is a `box`. The others are only separated by a line. */
  boxed?: boolean;
}

/** The common look of the management lists. The items have to be `li` elements. */
export function ListPanel<T>({ title, action, filters, query, onPageChange, renderItem, boxed }: Props<T>) {
  return (
    <section className="panel p-4 sm:p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-bold">{title}</h2>
        {action}
      </div>
      {filters && <div className="bg-muted mb-2 flex flex-wrap gap-2 rounded-lg p-3">{filters}</div>}
      <QueryView query={query}>
        {(page) => (
          <div aria-busy={query.isPlaceholderData}>
            {page.items.length === 0 && <Message title="Nincs találat" />}
            <ul className={boxed ? 'mt-4 space-y-3' : 'divide-y'}>{page.items.map(renderItem)}</ul>
            <Pagination page={page} onChange={onPageChange} />
          </div>
        )}
      </QueryView>
    </section>
  );
}
