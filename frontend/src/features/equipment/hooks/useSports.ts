import { queryOptions, useMutation, useQuery } from '@tanstack/react-query';
import { api, unwrap } from '@/api/client';

export const sportsQuery = queryOptions({ queryKey: ['sports'], queryFn: () => unwrap(api.GET('/api/sports')) });

export const useSports = () => useQuery(sportsQuery);

/** Creates the sport, or renames it if it has an id. */
export const useSaveSport = () =>
  useMutation({
    mutationFn: ({ id, name }: { id?: string; name: string }) =>
      id
        ? unwrap(api.PUT('/api/sports/{sportId}', { params: { path: { sportId: id } }, body: { name } }))
        : unwrap(api.POST('/api/sports', { body: { name } })),
    meta: { success: 'A sportot elmentettük.', inlineError: true },
  });

export const useDeleteSport = () =>
  useMutation({
    mutationFn: (sportId: string) => api.DELETE('/api/sports/{sportId}', { params: { path: { sportId } } }),
    meta: { success: 'A sportot töröltük.' },
  });
