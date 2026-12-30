import { useState } from 'react';
import type { EventLog } from '@/api/types';
import { MANAGER_ROLES, ROLE_LABELS } from '@/auth/roles';
import { useAuth } from '@/auth/useAuth';
import { Pagination } from '@/components/Pagination';
import { Message, QueryView } from '@/components/states';
import { StatusBadge } from '@/components/StatusBadge';
import { formatInstant } from '@/lib/time';
import { type EventLogFilter, NO_FILTER, useEventLog } from '../hooks/useEventLog';
import { CATEGORY_LABELS } from '../utils/categories';
import { EventLogFilters } from './EventLogFilters';

/** Who did what and when. The server decides which events the user may see. */
export function EventLogPanel() {
  const { hasRole } = useAuth();
  const [filter, setFilter] = useState(NO_FILTER);
  const [page, setPage] = useState(0);
  const logs = useEventLog(filter, page);

  const applyFilter = (next: EventLogFilter) => {
    setFilter(next);
    setPage(0);
  };

  return (
    <div className="space-y-4">
      <EventLogFilters
        filter={filter}
        manager={MANAGER_ROLES.some(hasRole)}
        onChange={(changes) => applyFilter({ ...filter, ...changes })}
        onReset={() => applyFilter(NO_FILTER)}
      />
      <QueryView query={logs}>
        {(data) => (
          <div aria-busy={logs.isPlaceholderData}>
            {data.items.length === 0 && <Message title="Nincs ilyen esemény" />}
            <ul className="divide-y">
              {data.items.map((log) => (
                <LogRow key={log.id} log={log} />
              ))}
            </ul>
            <Pagination page={data} onChange={setPage} />
          </div>
        )}
      </QueryView>
    </div>
  );
}

function LogRow({ log }: { log: EventLog }) {
  const forSomebodyElse = log.affectedUserName && log.affectedUserName !== log.actorName;
  return (
    <li className="flex flex-wrap items-baseline gap-x-4 gap-y-1 py-2 text-sm sm:grid sm:grid-cols-[9.5rem_5.5rem_1fr]">
      <time dateTime={log.createdAt} className="text-muted-foreground tabular-nums">
        {formatInstant(log.createdAt)}
      </time>
      <span>
        <StatusBadge tone="info">{CATEGORY_LABELS[log.category]}</StatusBadge>
      </span>
      <p className="min-w-0 break-words max-sm:w-full">
        <span className="font-medium">{log.message.replaceAll('->', '→')}</span>
        <span className="text-muted-foreground ml-3">
          {log.actorName} ({ROLE_LABELS[log.actorRole]})
          {forSomebodyElse && `, érintett: ${log.affectedUserName}`}
        </span>
      </p>
    </li>
  );
}
