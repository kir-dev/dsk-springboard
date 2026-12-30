import { keepPreviousData, queryOptions, useMutation, useQuery } from '@tanstack/react-query';
import { api, unwrap } from '@/api/client';
import type { ReservationStatus, SaveReservation } from '@/api/types';
import type { Day } from '@/lib/time';
import { toRules, toTakenSlots } from '../utils/slots';

/** Seven days from the given one. */
export const gymCalendarQuery = (from: Day) =>
  queryOptions({
    queryKey: ['gym', 'calendar', from],
    queryFn: () => unwrap(api.GET('/api/gym-reservations/calendar', { params: { query: { from } } })),
    select: (calendar) => ({
      from: calendar.from,
      rules: toRules(calendar.rules),
      taken: toTakenSlots(calendar.slots),
    }),
    placeholderData: keepPreviousData,
  });

export const useGymCalendar = (...args: Parameters<typeof gymCalendarQuery>) => useQuery(gymCalendarQuery(...args));

export const useBookGym = () =>
  useMutation({
    mutationFn: (body: SaveReservation) => unwrap(api.POST('/api/gym-reservations', { body })),
    meta: { success: 'Lefoglaltad a boxtermet.' },
  });

export const ownReservationsQuery = (page: number, size = 5) =>
  queryOptions({
    queryKey: ['gym', 'own', { page, size }],
    queryFn: () => unwrap(api.GET('/api/gym-reservations/mine', { params: { query: { page, size } } })),
    placeholderData: keepPreviousData,
  });

export const useOwnReservations = (...args: Parameters<typeof ownReservationsQuery>) => useQuery(ownReservationsQuery(...args));

const CANCELLED = { success: 'A foglalást visszavontuk.' };

export const useCancelReservation = () =>
  useMutation({
    mutationFn: (reservationId: string) =>
      unwrap(api.POST('/api/gym-reservations/{reservationId}/cancel', { params: { path: { reservationId } } })),
    meta: CANCELLED,
  });

// The rest is for managers.

export const allReservationsQuery = (filter: { status?: ReservationStatus; q: string; page: number }) =>
  queryOptions({
    queryKey: ['gym', 'all', filter],
    queryFn: () =>
      unwrap(api.GET('/api/admin/gym-reservations', { params: { query: { ...filter, q: filter.q || undefined } } })),
    placeholderData: keepPreviousData,
  });

export const useAllReservations = (...args: Parameters<typeof allReservationsQuery>) => useQuery(allReservationsQuery(...args));

export const useCancelAnyReservation = () =>
  useMutation({
    mutationFn: (reservationId: string) =>
      unwrap(api.POST('/api/admin/gym-reservations/{reservationId}/cancel', { params: { path: { reservationId } } })),
    meta: CANCELLED,
  });

export const useMoveReservation = () =>
  useMutation({
    mutationFn: ({ reservationId, ...body }: SaveReservation & { reservationId: string }) =>
      unwrap(api.PUT('/api/admin/gym-reservations/{reservationId}', { params: { path: { reservationId } }, body })),
    meta: { success: 'A foglalást módosítottuk.', inlineError: true },
  });
