import { keepPreviousData, queryOptions, useMutation, useQuery } from '@tanstack/react-query';
import { api, unwrap } from '@/api/client';
import type { CreateRenting, Renting, RentingStatus } from '@/api/types';
import { preloadImages } from '@/lib/preloadImages';
import { type LocalPeriod, toInstant } from '@/lib/time';

/** Free pieces of the given equipment. What does not exist any more is missing from the answer. */
export const availabilityQuery = (equipmentIds: string[], period: LocalPeriod | null) =>
  queryOptions({
    queryKey: ['equipment', 'availability', { equipmentIds, period }],
    enabled: period !== null && equipmentIds.length > 0,
    queryFn: () =>
      unwrap(
        api.GET('/api/rentings/availability', {
          params: { query: { equipmentIds, start: toInstant(period!.start), end: toInstant(period!.end) } },
        }),
      ),
    placeholderData: keepPreviousData,
  });

export const useAvailability = (...args: Parameters<typeof availabilityQuery>) => useQuery(availabilityQuery(...args));

const preloadItems = (rentings: Pick<Renting, 'items'>[]) =>
  preloadImages(rentings.flatMap((renting) => renting.items.map((item) => item.thumbnailUrl)));

export const ownRentingsQuery = (page: number, size = 5) =>
  queryOptions({
    queryKey: ['rentings', 'own', { page, size }],
    queryFn: async () => {
      const result = await unwrap(api.GET('/api/rentings/mine', { params: { query: { page, size } } }));
      await preloadItems(result.items);
      return result;
    },
    placeholderData: keepPreviousData,
  });

export const useOwnRentings = (...args: Parameters<typeof ownRentingsQuery>) => useQuery(ownRentingsQuery(...args));

/**
 * @param onCreated runs before the lists are loaded again. If the cart were emptied only after that, it would complain
 * for a moment that its pieces have just been taken.
 */
export const useCreateRenting = (onCreated: () => void) =>
  useMutation({
    mutationFn: async (body: CreateRenting) => {
      const renting = await unwrap(api.POST('/api/rentings', { body }));
      onCreated();
      return renting;
    },
  });

export const useCancelRenting = () =>
  useMutation({
    mutationFn: (rentingId: string) =>
      unwrap(api.POST('/api/rentings/{rentingId}/cancel', { params: { path: { rentingId } } })),
    meta: { success: 'A bérlést visszavontuk.' },
  });

// The rest is for managers.

export const allRentingsQuery = (filter: { status: RentingStatus[]; q: string; page: number }) =>
  queryOptions({
    queryKey: ['rentings', 'all', filter],
    queryFn: async () => {
      const query = { ...filter, q: filter.q || undefined };
      const result = await unwrap(api.GET('/api/admin/rentings', { params: { query } }));
      await preloadItems(result.items.map((item) => item.renting));
      return result;
    },
    placeholderData: keepPreviousData,
  });

export const useAllRentings = (...args: Parameters<typeof allRentingsQuery>) => useQuery(allRentingsQuery(...args));

export const useUpdateRentingStatus = () =>
  useMutation({
    mutationFn: ({ rentingId, status }: { rentingId: string; status: RentingStatus }) =>
      unwrap(api.PATCH('/api/admin/rentings/{rentingId}/status', { params: { path: { rentingId } }, body: { status } })),
    meta: { success: 'A bérlés állapota megváltozott.' },
  });
