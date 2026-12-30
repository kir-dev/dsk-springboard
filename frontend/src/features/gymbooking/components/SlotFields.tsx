import type { ReactNode } from 'react';
import { FormField } from '@/components/FormField';
import { TimeSelect } from '@/components/TimeSelect';
import { type Day, now } from '@/lib/time';
import { endOptions, type Rules, type Selection, selectionFrom, startOptions, type TakenSlot } from '../utils/slots';

interface Props {
  day: Day;
  rules: Rules;
  taken: TakenSlot[];
  selection: Selection | null;
  onChange: (selection: Selection) => void;
  /** A start that may stay, although it is already in the past. */
  keepStart?: number;
  dayField: ReactNode;
}

/** Day, start and end of a booking. Offers only what is free and allowed. */
export function SlotFields({ day, rules, taken, selection, onChange, keepStart, dayField }: Props) {
  const starts = startOptions(day, rules, taken, now());
  if (keepStart !== undefined && !starts.includes(keepStart)) starts.unshift(keepStart);

  return (
    <>
      {dayField}
      <FormField label="Kezdés">
        {(control) => (
          <TimeSelect
            {...control}
            disabled={starts.length === 0}
            value={selection?.start ?? null}
            options={starts}
            onChange={(start) => onChange(selectionFrom(day, start, rules, taken))}
          />
        )}
      </FormField>
      <FormField label="Vége">
        {(control) => (
          <TimeSelect
            {...control}
            disabled={!selection}
            value={selection?.end ?? null}
            options={selection ? endOptions(day, selection.start, rules, taken) : []}
            onChange={(end) => selection && onChange({ ...selection, end })}
          />
        )}
      </FormField>
    </>
  );
}
