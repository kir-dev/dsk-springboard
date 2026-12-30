import type { RentingStatus } from '@/api/types';
import type { Tone } from '@/components/StatusBadge';

export const RENTING_STATUSES: Record<RentingStatus, { label: string; tone: Tone }> = {
  REQUESTED: { label: 'Elbírálásra vár', tone: 'warning' },
  ACCEPTED: { label: 'Elfogadva', tone: 'success' },
  REJECTED: { label: 'Elutasítva', tone: 'danger' },
  ISSUED: { label: 'Kiadva', tone: 'info' },
  RETURNED: { label: 'Visszahozva', tone: 'neutral' },
  CANCELLED: { label: 'Visszavonva', tone: 'neutral' },
};
