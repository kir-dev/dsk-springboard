import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ConfirmButton } from '@/components/ConfirmButton';
import { Pagination } from '@/components/Pagination';
import { Message, QueryView } from '@/components/states';
import { Button } from '@/components/ui/button';
import { formatPeriod, toLocalPeriod } from '@/lib/time';
import { useCancelRenting, useOwnRentings } from '../hooks/useRentings';
import { RentingItems } from './RentingItems';
import { RentingStatusBadges } from './RentingStatusBadges';

export function OwnRentings() {
  const [page, setPage] = useState(0);
  const rentings = useOwnRentings(page);
  const cancel = useCancelRenting();

  return (
    <QueryView query={rentings}>
      {(data) => (
        <>
          {data.items.length === 0 && (
            <Message
              title="Még nem béreltél semmit"
              action={
                <Button asChild variant="outline">
                  <Link to="/renting">Bérelek</Link>
                </Button>
              }
            />
          )}
          <ul className="space-y-3">
            {data.items.map((renting) => (
              <li key={renting.id} className="box space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-semibold">{formatPeriod(toLocalPeriod(renting))}</p>
                  <RentingStatusBadges renting={renting} />
                </div>
                <div className="flex flex-wrap items-end justify-between gap-2">
                  <RentingItems items={renting.items} />
                  {renting.cancellable && (
                    <ConfirmButton
                      variant="outline"
                      size="sm"
                      question="Visszavonod a bérlést?"
                      explanation={`${formatPeriod(toLocalPeriod(renting))}. A sportszereket ezután más is kikérheti.`}
                      confirmLabel="Bérlés visszavonása"
                      onConfirm={() => cancel.mutateAsync(renting.id)}
                    >
                      Visszavonás
                    </ConfirmButton>
                  )}
                </div>
              </li>
            ))}
          </ul>
          <Pagination page={data} onChange={setPage} />
        </>
      )}
    </QueryView>
  );
}
