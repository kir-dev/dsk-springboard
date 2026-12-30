import { DayPicker } from '@/components/DayPicker';
import { FormField } from '@/components/FormField';
import { SearchForm } from '@/components/SearchForm';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { today } from '@/lib/time';
import type { EventLogFilter } from '../hooks/useEventLog';
import { CATEGORIES, CATEGORY_LABELS } from '../utils/categories';

interface Props {
  filter: EventLogFilter;
  /** Only managers can filter by person and type. */
  manager: boolean;
  onChange: (changes: Partial<EventLogFilter>) => void;
  onReset: () => void;
}

export function EventLogFilters({ filter, manager, onChange, onReset }: Props) {
  const active = filter.from || filter.to || filter.q || filter.categories.length > 0;
  return (
    <div className="bg-muted space-y-4 rounded-lg p-4">
      <div className="grid items-end gap-3 sm:grid-cols-2 lg:grid-cols-[11.5rem_11.5rem_1fr]">
        <FormField label="Ettől a naptól">
          {(control) => (
            <DayPicker
              id={control.id}
              value={filter.from}
              max={filter.to ?? today()}
              onChange={(from) => onChange({ from })}
            />
          )}
        </FormField>
        <FormField label="Eddig a napig">
          {(control) => (
            <DayPicker
              id={control.id}
              value={filter.to}
              min={filter.from ?? undefined}
              max={today()}
              onChange={(to) => onChange({ to })}
            />
          )}
        </FormField>
        {manager && (
          <SearchForm
            label="Név vagy e-mail-cím"
            value={filter.q}
            onSearch={(q) => onChange({ q })}
            className="sm:col-span-2 lg:col-span-1"
          />
        )}
      </div>
      {manager && (
        <fieldset className="flex flex-wrap gap-x-5 gap-y-2">
          <legend className="sr-only">Események típusa</legend>
          {CATEGORIES.map((category) => (
            <label key={category} className="flex items-center gap-2 text-sm">
              <Checkbox
                className="bg-white"
                checked={filter.categories.includes(category)}
                onCheckedChange={(checked) =>
                  onChange({
                    categories: checked
                      ? [...filter.categories, category]
                      : filter.categories.filter((other) => other !== category),
                  })
                }
              />
              {CATEGORY_LABELS[category]}
            </label>
          ))}
        </fieldset>
      )}
      {active && (
        <Button variant="outline" size="sm" onClick={onReset}>
          Szűrők törlése
        </Button>
      )}
    </div>
  );
}
