import type { QueryClient } from '@tanstack/react-query';
import { type LoaderFunctionArgs, redirect } from 'react-router-dom';
import type { User, UserRole } from './api/types';
import { loginPath, returnPathOf, takeReturnPath } from './auth/returnPath';
import { currentUserQuery } from './auth/useAuth';
import { SECTIONS } from './features/admin/utils/sections';
import { readUrl } from './hooks/useUrlState';
import { type LoadData, loginData } from './pageData';

/** A slow server must not make the links look dead. After this the page opens, and shows that it is still loading. */
const LIMIT_MS = 1000;

export function createLoaders(client: QueryClient) {
  /** Undefined if the server did not answer, the page itself will tell that. */
  const loadUser = (): Promise<User | null | undefined> => client.ensureQueryData(currentUserQuery).catch(() => undefined);

  const load = async <U>(data: LoadData<U> | undefined, request: Request, user: U) => {
    if (!data) return;
    const url = readUrl(new URL(request.url).searchParams);
    await Promise.race([
      Promise.all(data({ client, url, user })),
      new Promise((resolve) => setTimeout(resolve, LIMIT_MS)),
    ]);
  };

  return {
    /** AuthSCH and Google always return to the home page, this continues where the user was sent away. */
    root: async () => {
      const path = (await loadUser()) ? takeReturnPath() : null;
      return path ? redirect(path) : null;
    },

    login: async ({ request }: LoaderFunctionArgs) => {
      if (await loadUser()) return redirect(returnPathOf(new URL(request.url).searchParams) ?? '/');
      await load(loginData, request, null);
      return null;
    },

    adminIndex: async () => {
      const user = await loadUser();
      const first = SECTIONS.find(({ role }) => user?.roles.includes(role));
      return first ? redirect(`/admin/${first.path}`) : null;
    },

    publicPage:
      (data?: LoadData<User | null>) =>
      async ({ request }: LoaderFunctionArgs) => {
        await load(data, request, (await loadUser()) ?? null);
        return null;
      },

    /** RequireAuth decides again what may be shown, here it only saves the useless requests and an empty page. */
    protectedPage:
      (data?: LoadData<User>, roles?: UserRole[]) =>
      async ({ request }: LoaderFunctionArgs) => {
        const user = await loadUser();
        const { pathname, search } = new URL(request.url);
        if (user === null) return redirect(loginPath(pathname + search));
        if (user && (!roles || roles.some((role) => user.roles.includes(role)))) await load(data, request, user);
        return null;
      },
  };
}
