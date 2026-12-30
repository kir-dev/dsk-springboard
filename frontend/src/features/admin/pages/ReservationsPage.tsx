import { useState } from 'react';
import { ConfirmButton } from '@/components/ConfirmButton';
import { SearchForm } from '@/components/SearchForm';
import { Button } from '@/components/ui/button';
import { Select } from '@/components/Select';
import { type MovableReservation, MoveReservationDialog } from '@/features/gymbooking/components/MoveReservationDialog';
import { ReservationStatusBadge } from '@/features/gymbooking/components/ReservationStatusBadge';
import { useAllReservations, useCancelAnyReservation } from '@/features/gymbooking/hooks/useReservations';
import { useUrlState } from '@/hooks/useUrlState';
import { formatPeriod, toLocalPeriod } from '@/lib/time';
import { Contact } from '../components/Contact';
import { ListPanel } from '../components/ListPanel';
import { reservationFilterOf } from '../utils/filters';

export function ReservationsPage() {
  const url = useUrlState();
  const filter = reservationFilterOf(url);
  const reservations = useAllReservations(filter);
  const cancel = useCancelAnyReservation();
  const [moved, setMoved] = useState<MovableReservation | null>(null);

  return (
    <>
      <ListPanel
        title="Boxterem-foglalások"
        filters={
          <>
            <Select
              aria-label="Állapot"
              value={filter.status ?? ''}
              options={[
                { value: '', label: 'Minden állapot' },
                { value: 'BOOKED', label: 'Érvényes' },
                { value: 'CANCELLED', label: 'Visszavont' },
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
        query={reservations}
        onPageChange={url.setPage}
        renderItem={({ reservation, user, editable }) => {
          const period = formatPeriod(toLocalPeriod(reservation));
          return (
            <li key={reservation.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3">
              <div className="w-full sm:w-52">
                <Contact user={user} />
              </div>
              <div className="mr-auto min-w-0">
                <p className="font-semibold break-words">{reservation.title}</p>
                <p className="text-sm">{period}</p>
              </div>
              <ReservationStatusBadge reservation={reservation} />
              {editable && (
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      setMoved({ ...reservation, user })
                    }
                  >
                    Módosítás
                  </Button>
                  <ConfirmButton
                    size="sm"
                    variant="outline"
                    question="Visszavonod a foglalást?"
                    explanation={`${user.displayName}, ${period}. Az időpontot ezután más is lefoglalhatja.`}
                    confirmLabel="Foglalás visszavonása"
                    onConfirm={() => cancel.mutateAsync(reservation.id)}
                  >
                    Visszavonás
                  </ConfirmButton>
                </div>
              )}
            </li>
          );
        }}
      />
      {moved && <MoveReservationDialog reservation={moved} onClose={() => setMoved(null)} />}
    </>
  );
}
