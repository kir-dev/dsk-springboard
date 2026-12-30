/**
 * AuthSCH and Google always send the user back to the home page. The page that asked for the login is remembered here
 * for the time of the detour.
 */
const KEY = 'dsk.return-path';

export function saveReturnPath(path: string): void {
  sessionStorage.setItem(KEY, path);
}

export function takeReturnPath(): string | null {
  const path = sessionStorage.getItem(KEY);
  sessionStorage.removeItem(KEY);
  return path;
}

/** The login page with the address to open after it. */
export const loginPath = (from: string) => `/login?from=${encodeURIComponent(from)}`;

/** The address given by [loginPath]. Anybody can write a link, so only addresses inside this site are accepted. */
export function returnPathOf(params: URLSearchParams): string | null {
  const from = params.get('from');
  return from && /^\/(?![/\\])/.test(from) ? from : null;
}
