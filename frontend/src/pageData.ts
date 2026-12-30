import type { QueryClient } from '@tanstack/react-query';
import type { User } from './api/types';
import { loginOptionsQuery } from './features/login/hooks/useLogin';
import type { UrlValues } from './hooks/useUrlState';

interface Context<U> {
  client: QueryClient;
  url: UrlValues;
  user: U;
}

/** Starts the requests of a page. */
export type LoadData<U> = (context: Context<U>) => Promise<unknown>[];
type Public = LoadData<User | null>;

/*
 * What the pages show when they open. It is loaded before the page appears, so the previous page is replaced by a
 * finished one. The pages use the same queries, something missing from here would only appear a moment later.
 */

export const loginData: Public = ({ client }) => [client.prefetchQuery(loginOptionsQuery)];
