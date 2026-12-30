import type { ComponentProps } from 'react';
import { formatMinutes } from '@/lib/time';
import { Select } from './Select';

interface Props extends Omit<ComponentProps<typeof Select>, 'value' | 'options' | 'onChange' | 'placeholder'> {
  /** Minutes since midnight. */
  value: number | null;
  options: number[];
  onChange: (minutes: number) => void;
}

export function TimeSelect({ value, options, onChange, ...select }: Props) {
  return (
    <Select
      {...select}
      placeholder="--:--"
      value={value === null ? null : String(value)}
      options={options.map((minutes) => ({ value: String(minutes), label: formatMinutes(minutes) }))}
      onChange={(minutes) => onChange(Number(minutes))}
    />
  );
}
