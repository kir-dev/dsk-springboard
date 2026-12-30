import type { Reservation } from '@/api/types';
import { StatusBadge } from '@/components/StatusBadge';

export function ReservationStatusBadge({ reservation }: { reservation: Reservation }) {
  if (reservation.status === 'CANCELLED') return <StatusBadge tone="neutral">Visszavonva</StatusBadge>;
  if (Date.parse(reservation.endTime) <= Date.now()) return <StatusBadge tone="neutral">Lezajlott</StatusBadge>;
  return <StatusBadge tone="success">Lefoglalva</StatusBadge>;
}
