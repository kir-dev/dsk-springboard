import type { RentingStatus, ReservationStatus } from '@/api/types';
import type { UrlValues } from '@/hooks/useUrlState';
import { GRANTABLE_ROLES } from './grantableRoles';

// The filters of the management lists, as they are stored in the URL.

export const RENTING_STATES: Record<string, { label: string; statuses: RentingStatus[] }> = {
  requested: { label: 'Elbírálásra vár', statuses: ['REQUESTED'] },
  accepted: { label: 'Kiadásra vár', statuses: ['ACCEPTED'] },
  issued: { label: 'Kiadva', statuses: ['ISSUED'] },
  closed: { label: 'Lezárt', statuses: ['RETURNED', 'REJECTED', 'CANCELLED'] },
};

const RESERVATION_STATUSES: readonly ReservationStatus[] = ['BOOKED', 'CANCELLED'];

export const rentingStateOf = (url: UrlValues) => url.oneOf('status', Object.keys(RENTING_STATES));

export function rentingFilterOf(url: UrlValues) {
  const state = rentingStateOf(url);
  return { status: state ? RENTING_STATES[state]!.statuses : [], q: url.get('q'), page: url.page };
}

export const reservationFilterOf = (url: UrlValues) => ({
  status: url.oneOf('status', RESERVATION_STATUSES) ?? undefined,
  q: url.get('q'),
  page: url.page,
});

export const userFilterOf = (url: UrlValues) => ({
  q: url.get('q'),
  role: url.oneOf('role', GRANTABLE_ROLES) ?? undefined,
  page: url.page,
});
