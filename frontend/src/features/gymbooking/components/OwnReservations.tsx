import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ConfirmButton } from '@/components/ConfirmButton';
import { Pagination } from '@/components/Pagination';
import { Message, QueryView } from '@/components/states';
import { Button } from '@/components/ui/button';
import { formatPeriod, toLocalPeriod } from '@/lib/time';
import { useCancelReservation, useOwnReservations } from '../hooks/useReservations';
import { ReservationStatusBadge } from './ReservationStatusBadge';

export function OwnReservations() {
  const [page, setPage] = useState(0);
  const reservations = useOwnReservations(page);
  const cancel = useCancelReservation();

  return (
    <QueryView query={reservations}>
      {(data) => (
        <>
          {data.items.length === 0 && (
            <Message
              title="Még nem foglaltál boxtermet"
              action={
                <Button asChild variant="outline">
                  <Link to="/gym">Foglalok</Link>
                </Button>
              }
            />
          )}
          <ul className="divide-y">
            {data.items.map((reservation) => (
              <li key={reservation.id} className="flex min-h-14 flex-wrap items-center gap-x-3 gap-y-2 py-2.5">
                <div className="mr-auto min-w-0">
                  <p className="font-semibold break-words">{reservation.title}</p>
                  <p className="text-sm">{formatPeriod(toLocalPeriod(reservation))}</p>
                </div>
                <ReservationStatusBadge reservation={reservation} />
                {reservation.cancellable && (
                  <ConfirmButton
                    variant="outline"
                    size="sm"
                    question="Visszavonod a foglalást?"
                    explanation={`${formatPeriod(toLocalPeriod(reservation))}. Az időpontot ezután más is lefoglalhatja.`}
                    confirmLabel="Foglalás visszavonása"
                    onConfirm={() => cancel.mutateAsync(reservation.id)}
                  >
                    Visszavonás
                  </ConfirmButton>
                )}
              </li>
            ))}
          </ul>
          <Pagination page={data} onChange={setPage} />
        </>
      )}
    </QueryView>
  );
}
