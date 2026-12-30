import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import type { Page } from '@/api/types';

/** Stands in for the backend. Tests add what they need with `server.use`. */
export const server = setupServer(
  http.get('/api/users/me', () => problem(401, 'Bejelentkezés szükséges.')),
  http.get('/api/auth/options', () => HttpResponse.json({ mockLogin: false, providers: [] })),
  http.get('/api/news', () => HttpResponse.json(pageOf([]))),
  http.get('/api/sports', () => HttpResponse.json([])),
);

export const problem = (status: number, detail: string, fieldErrors?: Record<string, string>) =>
  HttpResponse.json({ status, detail, fieldErrors }, { status });

export const pageOf = <T>(items: T[], page: Partial<Page<T>> = {}): Page<T> => ({
  items,
  page: 0,
  size: 20,
  totalElements: items.length,
  totalPages: items.length ? 1 : 0,
  ...page,
});
