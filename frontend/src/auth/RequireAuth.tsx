import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import type { UserRole } from '@/api/types';
import { ErrorState, LoadingState, Message } from '@/components/states';
import { loginPath } from './returnPath';
import { useAuth } from './useAuth';
import { UserContext } from './useUser';

interface Props {
  /** Any of these is enough. Without it every logged in user may enter. */
  roles?: UserRole[];
  children: ReactNode;
}

/** Shows its content only to those who may see it. Guests are sent to the login page and come back after it. */
export function RequireAuth({ roles, children }: Props) {
  const { user, query, hasRole } = useAuth();
  const location = useLocation();

  if (query.isPending) return <LoadingState />;
  if (query.isError && !user) return <ErrorState error={query.error} onRetry={() => void query.refetch()} />;
  if (!user) return <Navigate to={loginPath(location.pathname + location.search)} replace />;
  if (roles && !roles.some(hasRole)) {
    return <Message title="Ehhez nincs jogosultságod">Ha szükséged van rá, kérd egy admintól.</Message>;
  }
  return <UserContext value={user}>{children}</UserContext>;
}
