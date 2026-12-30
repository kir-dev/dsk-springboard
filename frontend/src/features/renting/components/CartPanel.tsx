import { Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { EquipmentImage } from '@/features/equipment/components/EquipmentImage';
import { formatPeriod, type LocalPeriod } from '@/lib/time';
import type { CartLine } from '../utils/cart';
import { QuantityStepper } from './QuantityStepper';

interface Props {
  period: LocalPeriod | null;
  periodExpired: boolean;
  lines: CartLine[];
  /** False while the stock is being checked, or if it could not be checked. */
  checked: boolean;
  sending: boolean;
  onCountChange: (equipmentId: string, count: number) => void;
  onClear: () => void;
  onSend: () => void;
}

export function CartPanel(props: Props) {
  const { period, periodExpired, lines, checked, sending, onCountChange, onClear, onSend } = props;
  const hasProblem = lines.some((line) => line.problem);

  return (
    <section id="cart" aria-labelledby="cart-title" className="panel scroll-mt-20 p-4 sm:p-5">
      <div className="flex items-center justify-between gap-2">
        <h2 id="cart-title" className="text-lg font-bold">
          Kosár
        </h2>
        {lines.length > 0 && (
          <Button variant="ghost" size="sm" disabled={sending} onClick={onClear}>
            Kosár ürítése
          </Button>
        )}
      </div>
      <p className="text-muted-foreground mt-1 text-sm">{period ? formatPeriod(period) : 'Még nincs időszak.'}</p>

      {lines.length === 0 ? (
        <p className="text-muted-foreground border-input my-4 rounded-lg border border-dashed px-4 py-6 text-center text-sm">
          Még üres. Válassz időszakot, és tedd ide, amire szükséged van.
        </p>
      ) : (
        <ul className="my-3 divide-y">
          {lines.map((line) => (
            <CartRow key={line.equipmentId} line={line} onCountChange={onCountChange} />
          ))}
        </ul>
      )}

      {hasProblem && (
        <p role="alert" className="error-note mb-3">
          Javítsd a megjelölt tételeket, utána elküldheted a kérést.
        </p>
      )}
      <Button
        size="lg"
        className="w-full"
        disabled={!period || periodExpired || lines.length === 0 || hasProblem || !checked || sending}
        onClick={onSend}
      >
        {sending ? 'Küldés…' : 'Bérlési kérés elküldése'}
      </Button>
      <p className="text-muted-foreground mt-2 text-center text-xs">A kérést a sporteszköz felelős fogadja el.</p>
    </section>
  );
}

function CartRow({ line, onCountChange }: { line: CartLine; onCountChange: Props['onCountChange'] }) {
  const { equipmentId, equipment, count, problem } = line;
  const name = equipment?.name ?? (problem === 'gone' ? 'Megszűnt sportszer' : 'Betöltés…');
  const available = equipment?.availableCount ?? 0;
  return (
    <li className="py-3">
      <div className="flex items-center gap-3">
        <EquipmentImage src={equipment?.thumbnailUrl} className="size-11 shrink-0 rounded-md border" />
        <span className="min-w-0 flex-1 text-sm leading-tight font-semibold break-words">{name}</span>
        {equipment && (
          <QuantityStepper
            label={name}
            count={count}
            max={available}
            onChange={(next) => onCountChange(equipmentId, next)}
          />
        )}
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label={`${name} törlése a kosárból`}
          onClick={() => onCountChange(equipmentId, 0)}
        >
          <Trash2 aria-hidden />
        </Button>
      </div>
      {problem && (
        <p className="error-note mt-1.5">
          {problem === 'gone' && 'Ez a sportszer már nem bérelhető, töröld a kosárból.'}
          {problem === 'not-enough' &&
            (available === 0
              ? 'Erre az időszakra nincs belőle szabad.'
              : `Erre az időszakra csak ${available} db szabad.`)}
        </p>
      )}
    </li>
  );
}
