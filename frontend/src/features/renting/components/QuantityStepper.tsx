import { Minus, Plus } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';

interface Props {
  /** What is counted, for screen readers. */
  label: string;
  count: number;
  max: number;
  /** Zero means that the item is not needed any more. */
  onChange: (count: number) => void;
}

export function QuantityStepper({ label, count, max, onChange }: Props) {
  // The field can be empty while typing, the cart cannot.
  const [text, setText] = useState(String(count));
  useEffect(() => setText(String(count)), [count]);

  const type = (value: string) => {
    if (!/^\d*$/.test(value)) return;
    const typed = Number(value);
    const next = Math.min(typed, max);
    setText(typed > max ? String(next) : value);
    if (next > 0) onChange(next);
  };

  return (
    <div role="group" aria-label={`${label} darabszáma`} className="border-input inline-flex items-center rounded-md border bg-white">
      <Button variant="ghost" size="icon-sm" aria-label="Eggyel kevesebb" onClick={() => onChange(count - 1)}>
        <Minus aria-hidden />
      </Button>
      <input
        inputMode="numeric"
        aria-label="Darabszám"
        value={text}
        onChange={(event) => type(event.target.value)}
        onBlur={() => setText(String(count))}
        className="focus-visible:ring-ring w-8 rounded-sm text-center text-sm font-semibold tabular-nums outline-none focus-visible:ring-2"
      />
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label="Eggyel több"
        disabled={count >= max}
        onClick={() => onChange(count + 1)}
      >
        <Plus aria-hidden />
      </Button>
    </div>
  );
}
