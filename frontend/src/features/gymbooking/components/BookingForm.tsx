import { useId, useState } from 'react';
import { FormField } from '@/components/FormField';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/Select';
import { type Day, formatDay } from '@/lib/time';
import { isBookable, isFree, type Rules, type Selection, type TakenSlot } from '../utils/slots';
import { SlotFields } from './SlotFields';

export const TITLE_LENGTH = 60;

interface Props {
  days: Day[];
  activeDay: Day;
  rules: Rules;
  taken: TakenSlot[];
  selection: Selection | null;
  sending: boolean;
  onDayChange: (day: Day) => void;
  onChange: (selection: Selection) => void;
  /** Calls `onBooked` if it succeeded. */
  onBook: (title: string, onBooked: () => void) => void;
}

export function BookingForm(props: Props) {
  const { days, activeDay, rules, taken, selection, sending, onDayChange, onChange, onBook } = props;
  const [title, setTitle] = useState('');
  const hintId = useId();
  const bookable = days.filter((day) => isBookable(day, rules));
  const lost = selection !== null && !isFree(selection, taken);

  if (bookable.length === 0) {
    return (
      <p className="text-muted-foreground text-sm">
        Erre a hétre nem lehet foglalni. Foglalható napok: {formatDay(rules.firstDay)} – {formatDay(rules.lastDay)}.
      </p>
    );
  }
  return (
    <form
      className="flex flex-wrap items-end gap-3"
      onSubmit={(event) => {
        event.preventDefault();
        onBook(title.trim(), () => setTitle(''));
      }}
    >
      <SlotFields
        day={activeDay}
        rules={rules}
        taken={taken}
        selection={selection}
        onChange={onChange}
        dayField={
          <FormField label="Nap" className="max-sm:w-full">
            {(control) => (
              <Select
                {...control}
                className="max-sm:w-full"
                placeholder="Válassz napot"
                value={bookable.includes(activeDay) ? activeDay : null}
                options={bookable.map((day) => ({
                  value: day,
                  label: formatDay(day, { weekday: 'long', month: 'short', day: 'numeric' }),
                }))}
                onChange={onDayChange}
              />
            )}
          </FormField>
        }
      />
      <FormField label="Cím" className="w-full sm:w-80">
        {(control) => (
          <Input
            {...control}
            aria-describedby={hintId}
            value={title}
            maxLength={TITLE_LENGTH}
            placeholder="Például: boxedzés"
            onChange={(event) => setTitle(event.target.value)}
          />
        )}
      </FormField>
      <Button type="submit" className="max-sm:w-full" disabled={!selection || !title.trim() || lost || sending}>
        {sending ? 'Foglalás…' : 'Foglalás'}
      </Button>
      {lost && !sending && (
        <p role="alert" className="error-note w-full">
          Ezt az időpontot közben lefoglalták. Válassz másikat.
        </p>
      )}
      <p id={hintId} className="text-muted-foreground w-full text-xs">
        A címet mindenki látja a naptárban, személyes adatot ne írj bele.
      </p>
    </form>
  );
}
