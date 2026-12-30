import { QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { Toaster } from 'sonner';
import { createQueryClient } from '@/api/queryClient';
import type { User } from '@/api/types';
import { createRoutes } from '@/routes';
import { server } from './server';

/** Opens the whole application at the given address, as a guest unless there is a user. */
export function renderApp(path: string, user?: User) {
  if (user) server.use(http.get('/api/users/me', () => HttpResponse.json(user)));
  const queryClient = createQueryClient();
  queryClient.setDefaultOptions({ queries: { ...queryClient.getDefaultOptions().queries, retry: false } });
  const router = createMemoryRouter(createRoutes(queryClient), { initialEntries: [path] });
  render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
      <Toaster />
    </QueryClientProvider>,
  );
  return { router, actions: userEvent.setup() };
}
