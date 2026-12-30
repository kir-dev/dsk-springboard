import type { Equipment } from '@/api/types';
import { Button } from '@/components/ui/button';
import { QuantityStepper } from './QuantityStepper';

interface Props {
  equipment: Equipment;
  /** Pieces in the cart. */
  count: number;
  /** False until there is a valid period. */
  canAdd: boolean;
  onCountChange: (count: number) => void;
}

/** Puts the equipment into the cart, and changes how many pieces are in it. */
export function RentingControls({ equipment, count, canAdd, onCountChange }: Props) {
  const available = equipment.availableCount ?? 0;
  if (count > 0) {
    return <QuantityStepper label={equipment.name} count={count} max={available} onChange={onCountChange} />;
  }
  return (
    <Button
      size="sm"
      disabled={!canAdd || available === 0}
      onClick={() => onCountChange(1)}
      aria-label={`Kosárba: ${equipment.name}`}
    >
      Kosárba
    </Button>
  );
}

export function Stock({ equipment: { count, availableCount } }: { equipment: Equipment }) {
  if (availableCount == null) return <>Összesen {count} db</>;
  if (availableCount === 0) return <span className="text-foreground font-semibold">Nincs szabad</span>;
  return (
    <>
      <span className="text-foreground font-semibold">{availableCount} szabad</span>
      <span className="text-muted-foreground"> / {count} db</span>
    </>
  );
}
