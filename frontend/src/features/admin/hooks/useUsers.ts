import { keepPreviousData, queryOptions, useMutation, useQuery } from '@tanstack/react-query';
import { api, unwrap } from '@/api/client';
import type { UserRole } from '@/api/types';

/** Everybody who has ever logged in. */
export const usersQuery = (filter: { q: string; role?: UserRole; page: number }) =>
  queryOptions({
    queryKey: ['users', filter],
    queryFn: () =>
      unwrap(api.GET('/api/admin/users', { params: { query: { ...filter, q: filter.q || undefined } } })),
    placeholderData: keepPreviousData,
  });

export const useUsers = (...args: Parameters<typeof usersQuery>) => useQuery(usersQuery(...args));

export const useUpdateRoles = () =>
  useMutation({
    mutationFn: ({ userId, roles }: { userId: string; roles: UserRole[] }) =>
      unwrap(api.PUT('/api/admin/users/{userId}/roles', { params: { path: { userId } }, body: { roles } })),
    meta: { success: 'A jogokat elmentettük.', inlineError: true },
  });
