import { queryOptions, useQuery } from '@tanstack/react-query';
import { api, isUnauthenticated, unwrap } from '@/api/client';
import { CURRENT_USER_KEY } from '@/api/queryClient';
import type { User, UserRole } from '@/api/types';

export const currentUserQuery = queryOptions({
  queryKey: CURRENT_USER_KEY,
  queryFn: async (): Promise<User | null> => {
    try {
      return await unwrap(api.GET('/api/users/me'));
    } catch (error) {
      if (isUnauthenticated(error)) return null;
      throw error;
    }
  },
});

/** The logged in user. The server checks every permission again, here they only decide what is worth showing. */
export function useAuth() {
  const query = useQuery(currentUserQuery);
  const user = query.data ?? null;
  return {
    user,
    query,
    /** Admins have every role, the server sends them all. */
    hasRole: (role: UserRole) => user?.roles.includes(role) ?? false,
  };
}
