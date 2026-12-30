import type { Renting } from '@/api/types';
import { StatusBadge } from '@/components/StatusBadge';
import { RENTING_STATUSES } from '../utils/status';

export function RentingStatusBadges({ renting }: { renting: Renting }) {
  const { label, tone } = RENTING_STATUSES[renting.status];
  return (
    <span className="flex flex-wrap gap-1.5">
      <StatusBadge tone={tone}>{label}</StatusBadge>
      {renting.overdue && <StatusBadge tone="danger">Lejárt, vissza kell hozni</StatusBadge>}
    </span>
  );
}
