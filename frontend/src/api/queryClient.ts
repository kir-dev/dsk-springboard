import { MutationCache, QueryCache, QueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { ApiError, errorMessage, isUnauthenticated } from './client';

declare module '@tanstack/react-query' {
  interface Register {
    mutationMeta: {
      /** Shown when the mutation succeeds. */
      success?: string;
      /** The form shows the error itself, so no toast is needed. */
      inlineError?: boolean;
    };
  }
}

export const CURRENT_USER_KEY = ['current-user'];

export function createQueryClient(): QueryClient {
  /** The session ended in the meantime. Forgetting the user makes the protected pages ask for a login. */
  const handleExpiredSession = (error: unknown) => {
    if (isUnauthenticated(error)) queryClient.setQueryData(CURRENT_USER_KEY, null);
  };

  const queryClient: QueryClient = new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        // Asking again only helps when the server or the network had a problem.
        retry: (failures, error) =>
          failures < 2 && !(error instanceof ApiError && error.status >= 400 && error.status < 500),
      },
    },
    queryCache: new QueryCache({ onError: handleExpiredSession }),
    mutationCache: new MutationCache({
      onError: (error, _variables, _result, mutation) => {
        handleExpiredSession(error);
        if (!mutation.meta?.inlineError) toast.error(errorMessage(error));
      },
      // Almost every change shows up in several places (calendar, stock, profile, event log), so everything visible is
      // loaded again. The mutation stays pending until then, so no button can act on outdated data.
      onSuccess: async (_data, _variables, _result, mutation) => {
        if (mutation.meta?.success) toast.success(mutation.meta.success);
        await queryClient.invalidateQueries();
      },
    }),
  });
  return queryClient;
}
