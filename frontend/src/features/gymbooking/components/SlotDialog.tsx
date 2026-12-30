import { useState } from 'react';
import { ConfirmButton } from '@/components/ConfirmButton';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { formatPeriod, toLocalPeriod } from '@/lib/time';
import { useCancelAnyReservation, useCancelReservation } from '../hooks/useReservations';
import type { TakenSlot } from '../utils/slots';
import { MoveReservationDialog } from './MoveReservationDialog';

/** A booking of the calendar. Users can only open their own ones, managers get the name and e-mail address, too. */
export function SlotDialog({ slot: { source }, onClose }: { slot: TakenSlot; onClose: () => void }) {
  const [moving, setMoving] = useState(false);
  const cancelOwn = useCancelReservation();
  const cancelAny = useCancelAnyReservation();
  const { title, user, own, startTime, endTime } = source;
  const id = source.reservationId!;
  const period = formatPeriod(toLocalPeriod(source));
  // Users can cancel until it starts, managers until it ends.
  const changeable = Date.now() < Date.parse(user && !own ? endTime : startTime);

  if (moving && user) {
    return <MoveReservationDialog reservation={{ id, title, startTime, endTime, user }} onClose={onClose} />;
  }
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="break-words">{title}</DialogTitle>
          <DialogDescription>
            {own ? 'Saját foglalás' : 'Foglalás'}, {period}
          </DialogDescription>
        </DialogHeader>
        {user && !own && (
          <p className="text-sm">
            <span className="font-semibold">{user.displayName}</span>
            {user.email && (
              <>
                {' · '}
                <a href={`mailto:${user.email}`}>
                  {user.email}
                </a>
              </>
            )}
          </p>
        )}
        {changeable ? (
          <DialogFooter>
            {user && (
              <Button variant="outline" onClick={() => setMoving(true)}>
                Módosítás
              </Button>
            )}
            <ConfirmButton
              variant="destructive"
              question="Visszavonod a foglalást?"
              explanation={`${period}. Az időpontot ezután más is lefoglalhatja.`}
              confirmLabel="Foglalás visszavonása"
              onConfirm={async () => {
                await (own ? cancelOwn : cancelAny).mutateAsync(id);
                onClose();
              }}
            >
              Visszavonás
            </ConfirmButton>
          </DialogFooter>
        ) : (
          <p className="text-muted-foreground text-sm">Ez a foglalás már nem módosítható.</p>
        )}
      </DialogContent>
    </Dialog>
  );
}
