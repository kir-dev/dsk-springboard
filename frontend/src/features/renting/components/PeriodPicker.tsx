import { DayPicker } from '@/components/DayPicker';
import { FormField } from '@/components/FormField';
import { TimeSelect } from '@/components/TimeSelect';
import type { LocalPeriod } from '@/lib/time';
import { changePeriod, endOptions, firstRentingDay, isExpired, startOptions } from '../utils/period';

interface Props {
  period: LocalPeriod | null;
  onChange: (period: LocalPeriod) => void;
}

export function PeriodPicker({ period, onChange }: Props) {
  const change = (...args: [Parameters<typeof changePeriod>[1]]) => onChange(changePeriod(period, ...args));
  const firstDay = firstRentingDay();
  const expired = period !== null && isExpired(period);

  return (
    <section aria-label="Időszak" className="panel p-4 sm:p-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex items-end gap-2">
          <FormField label="Kezdés" className="min-w-0 flex-1">
            {(control) => (
              <DayPicker
                id={control.id}
                value={period?.start.day ?? null}
                min={firstDay}
                onChange={(day) => change({ start: { day } })}
              />
            )}
          </FormField>
          <TimeSelect
            aria-label="Kezdés időpontja"
            disabled={!period}
            value={period?.start.minutes ?? null}
            options={startOptions()}
            onChange={(minutes) => change({ start: { minutes } })}
          />
        </div>
        <div className="flex items-end gap-2">
          <FormField label="Vége" className="min-w-0 flex-1">
            {(control) => (
              <DayPicker
                id={control.id}
                value={period?.end.day ?? null}
                min={period && !expired ? period.start.day : firstDay}
                onChange={(day) => change({ end: { day } })}
              />
            )}
          </FormField>
          <TimeSelect
            aria-label="Vége időpontja"
            disabled={!period}
            value={period?.end.minutes ?? null}
            options={period ? endOptions(period) : []}
            onChange={(minutes) => change({ end: { minutes } })}
          />
        </div>
      </div>
      {expired ? (
        <p role="alert" className="error-note mt-3">
          Ez az időszak már nem foglalható. Válassz új kezdőnapot, legkorábban holnapot.
        </p>
      ) : (
        <p className="text-muted-foreground mt-3 text-sm">
          {period
            ? 'A kártyákon az erre az időszakra szabad darabszámot látod.'
            : 'Először válaszd ki, mikorra kéred. Legkorábban holnaptól tudsz bérelni.'}
        </p>
      )}
    </section>
  );
}
