import { useState } from 'react';
import type { UserContact } from '@/api/types';
import { DayPicker } from '@/components/DayPicker';
import { FormError, FormField } from '@/components/FormField';
import { QueryView } from '@/components/states';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { type Day, formatPeriod, mondayOf, toInstants, toLocalPeriod } from '@/lib/time';
import { useGymCalendar, useMoveReservation } from '../hooks/useReservations';
import { isFree, type Selection } from '../utils/slots';
import { TITLE_LENGTH } from './BookingForm';
import { SlotFields } from './SlotFields';

export interface MovableReservation {
  id: string;
  title: string;
  startTime: string;
  endTime: string;
  user: UserContact;
}

/** Lets managers put a booking to another free time, or change its title. */
export function MoveReservationDialog({ reservation, onClose }: { reservation: MovableReservation; onClose: () => void }) {
  const original = toLocalPeriod(reservation);
  const [day, setDay] = useState<Day>(original.start.day);
  const [selection, setSelection] = useState<Selection | null>({
    day: original.start.day,
    start: original.start.minutes,
    end: original.end.minutes,
  });
  const [title, setTitle] = useState(reservation.title);
  const calendar = useGymCalendar(mondayOf(day));
  const move = useMoveReservation();

  const save = () => {
    if (!selection) return;
    const { startTime, endTime } = toInstants({
      start: { day: selection.day, minutes: selection.start },
      end: { day: selection.day, minutes: selection.end },
    });
    move.mutate({ reservationId: reservation.id, title: title.trim(), startTime, endTime }, { onSuccess: onClose });
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Foglalás módosítása</DialogTitle>
          <DialogDescription>
            {reservation.user.displayName}, most: {formatPeriod(original)}
          </DialogDescription>
        </DialogHeader>
        <QueryView query={calendar}>
          {({ rules, taken: all }) => {
            // Its own place counts as free.
            const taken = all.filter((slot) => slot.source.reservationId !== reservation.id);
            return (
              <form
                id="move-reservation"
                className="flex flex-wrap items-end gap-3"
                onSubmit={(event) => {
                  event.preventDefault();
                  if (selection && isFree(selection, taken)) save();
                }}
              >
                <FormField label="Cím" className="w-full">
                  {(control) => (
                    <Input
                      {...control}
                      value={title}
                      maxLength={TITLE_LENGTH}
                      onChange={(event) => setTitle(event.target.value)}
                    />
                  )}
                </FormField>
                <SlotFields
                  day={day}
                  rules={rules}
                  taken={taken}
                  selection={selection}
                  onChange={setSelection}
                  keepStart={day === original.start.day ? original.start.minutes : undefined}
                  dayField={
                    <FormField label="Nap" className="w-full">
                      {(control) => (
                        <DayPicker
                          id={control.id}
                          value={day}
                          min={rules.firstDay}
                          max={rules.lastDay}
                          onChange={(next) => {
                            setDay(next);
                            setSelection(null);
                          }}
                        />
                      )}
                    </FormField>
                  }
                />
              </form>
            );
          }}
        </QueryView>
        <FormError error={move.error} />
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Mégsem
          </Button>
          <Button type="submit" form="move-reservation" disabled={!selection || !title.trim() || move.isPending || calendar.isPlaceholderData}>
            Mentés
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
