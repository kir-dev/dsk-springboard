import createClient, { type Middleware } from 'openapi-fetch';
import type { paths } from './schema';

/** Every failed request ends up as one of these. The message is Hungarian and can be shown to the user. */
export class ApiError extends Error {
  readonly status: number;
  /** Messages by the name of the invalid field. */
  readonly fieldErrors: Record<string, string>;

  constructor(status: number, message: string, fieldErrors: Record<string, string> = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

export const isUnauthenticated = (error: unknown) => error instanceof ApiError && error.status === 401;

const UNEXPECTED_ERROR = 'Váratlan hiba történt. Próbáld újra később.';
const NETWORK_ERROR = 'Nem érjük el a szervert. Ellenőrizd a kapcsolatot, és próbáld újra.';

export function errorMessage(error: unknown): string {
  return error instanceof ApiError ? error.message : UNEXPECTED_ERROR;
}

async function toApiError(response: Response): Promise<ApiError> {
  // A proxy in front of the backend may answer with something else than JSON.
  const problem = await response.json().catch(() => null);
  return new ApiError(response.status, problem?.detail ?? UNEXPECTED_ERROR, problem?.fieldErrors ?? {});
}

const readCsrfToken = () => document.cookie.match(/(?:^|; )XSRF-TOKEN=([^;]*)/)?.[1];

const csrf: Middleware = {
  async onRequest({ request }) {
    if (request.method === 'GET') return;
    if (!readCsrfToken()) await api.GET('/api/auth/csrf');
    request.headers.set('X-XSRF-TOKEN', decodeURIComponent(readCsrfToken() ?? ''));
    return request;
  },
};

const errors: Middleware = {
  async onResponse({ response }) {
    if (!response.ok) throw await toApiError(response);
  },
  onError() {
    return new ApiError(0, NETWORK_ERROR);
  },
};

export const api = createClient<paths>({
  baseUrl: window.location.origin,
  // Looked up at every call, so that tests can replace it.
  fetch: (request) => globalThis.fetch(request),
});
api.use(csrf, errors);

/** The body of a successful response. Failed requests have already thrown an [ApiError]. */
export async function unwrap<T>(request: Promise<{ data?: T }>): Promise<T> {
  return (await request).data as T;
}
