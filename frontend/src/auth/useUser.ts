import { createContext, useContext } from 'react';
import type { User } from '@/api/types';

export const UserContext = createContext<User | null>(null);

/**
 * The logged in user on a page behind [RequireAuth]. Unlike with useAuth it can never be missing, not even in the
 * moment of the logout, because the page disappears together with the user.
 */
export function useUser(): User {
  const user = useContext(UserContext);
  if (!user) throw new Error('useUser only works inside RequireAuth');
  return user;
}
