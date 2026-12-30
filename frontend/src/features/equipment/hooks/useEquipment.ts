import { keepPreviousData, queryOptions, useMutation, useQuery } from '@tanstack/react-query';
import { api, unwrap } from '@/api/client';
import type { SaveEquipment } from '@/api/types';
import { preloadImages } from '@/lib/preloadImages';
import { type LocalPeriod, toInstant } from '@/lib/time';

export type EquipmentSort = 'NAME_ASC' | 'NAME_DESC';

export interface EquipmentFilter {
  q: string;
  sportId: string;
  sort: EquipmentSort;
  page: number;
}

export const EQUIPMENT_PAGE_SIZE = 12;

/** With a period it also tells how many pieces are free. */
export const equipmentSearchQuery = ({ q, sportId, sort, page }: EquipmentFilter, period?: LocalPeriod | null) =>
  queryOptions({
    queryKey: ['equipment', 'search', { q, sportId, sort, page, period }],
    queryFn: async () => {
      const result = await unwrap(
        api.GET('/api/equipments', {
          params: {
            query: {
              q: q || undefined,
              sportId: sportId || undefined,
              sort,
              page,
              size: EQUIPMENT_PAGE_SIZE,
              ...(period && { start: toInstant(period.start), end: toInstant(period.end) }),
            },
          },
        }),
      );
      // The cards appear together with their pictures.
      await preloadImages(result.items.map((item) => item.thumbnailUrl));
      return result;
    },
    // Paging replaces the cards only when the new ones have arrived.
    placeholderData: keepPreviousData,
  });

export const useEquipmentSearch = (...args: Parameters<typeof equipmentSearchQuery>) => useQuery(equipmentSearchQuery(...args));

export const equipmentQuery = (equipmentId: string | null) =>
  queryOptions({
    queryKey: ['equipment', equipmentId],
    enabled: equipmentId !== null,
    queryFn: () =>
      unwrap(api.GET('/api/equipments/{equipmentId}', { params: { path: { equipmentId: equipmentId! } } })),
  });

export const useEquipment = (...args: Parameters<typeof equipmentQuery>) => useQuery(equipmentQuery(...args));

/** Creates the equipment, or changes it if it has an id. The image is sent after it, in a request of its own. */
export const useSaveEquipment = () =>
  useMutation({
    mutationFn: ({ id, ...body }: SaveEquipment & { id?: string }) =>
      id
        ? unwrap(api.PUT('/api/equipments/{equipmentId}', { params: { path: { equipmentId: id } }, body }))
        : unwrap(api.POST('/api/equipments', { body })),
    meta: { success: 'A sportszert elmentettük.', inlineError: true },
  });

export const useDeleteEquipment = () =>
  useMutation({
    mutationFn: (equipmentId: string) =>
      api.DELETE('/api/equipments/{equipmentId}', { params: { path: { equipmentId } } }),
    meta: { success: 'A sportszert töröltük.' },
  });

export const useUploadEquipmentImage = () =>
  useMutation({
    mutationFn: ({ equipmentId, file }: { equipmentId: string; file: File }) =>
      unwrap(
        api.PUT('/api/equipments/{equipmentId}/image', {
          params: { path: { equipmentId } },
          // The generated type describes the file as text.
          body: { file: file as unknown as string },
          bodySerializer: () => {
            const form = new FormData();
            form.append('file', file);
            return form;
          },
        }),
      ),
    meta: { success: 'A képet feltöltöttük.', inlineError: true },
  });

export const useDeleteEquipmentImage = () =>
  useMutation({
    mutationFn: (equipmentId: string) =>
      api.DELETE('/api/equipments/{equipmentId}/image', { params: { path: { equipmentId } } }),
    meta: { success: 'A képet töröltük.' },
  });
