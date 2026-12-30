import { CalendarDays } from 'lucide-react';
import { useState } from 'react';
import { hu } from 'react-day-picker/locale/hu';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { type Day, formatShortDay } from '@/lib/time';

interface Props {
  value: Day | null;
  onChange: (day: Day) => void;
  min?: Day;
  max?: Day;
  id?: string;
  /** For screen readers, when there is no visible label. */
  label?: string;
}

// The calendar works with local dates, only their year, month and day matter.
const toDate = (day: Day) => new Date(`${day}T00:00:00`);
const pad = (value: number) => String(value).padStart(2, '0');
const toDay = (date: Date): Day => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

export function DayPicker({ value, onChange, min, max, id, label }: Props) {
  const [open, setOpen] = useState(false);
  const selected = value ? toDate(value) : undefined;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          id={id}
          type="button"
          variant="outline"
          className="border-input w-full justify-start font-normal"
          aria-label={label && `${label}: ${value ? formatShortDay(value) : 'nincs kiválasztva'}`}
        >
          <CalendarDays aria-hidden className="text-primary" />
          {value ? formatShortDay(value) : <span className="text-muted-foreground">Válassz napot</span>}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0" align="start">
        <Calendar
          mode="single"
          autoFocus
          locale={hu}
          selected={selected}
          defaultMonth={selected ?? (min ? toDate(min) : undefined)}
          startMonth={min ? toDate(min) : undefined}
          endMonth={max ? toDate(max) : undefined}
          disabled={[...(min ? [{ before: toDate(min) }] : []), ...(max ? [{ after: toDate(max) }] : [])]}
          onSelect={(date) => {
            // Clicking the selected day again would clear it.
            if (date) onChange(toDay(date));
            setOpen(false);
          }}
        />
      </PopoverContent>
    </Popover>
  );
}
