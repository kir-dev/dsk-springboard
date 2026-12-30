import { useLocation, useNavigation, useSearchParams } from 'react-router-dom';

/** What the pages read from the search part of the URL. */
export function readUrl(params: URLSearchParams) {
  return {
    get: (name: string) => params.get(name) ?? '',
    /** The value of a parameter, if it is one of the allowed ones. */
    oneOf: <T extends string>(name: string, allowed: readonly T[]): T | null =>
      allowed.find((value) => value === params.get(name)) ?? null,
    /** Counted from one in the URL, from zero everywhere else. */
    page: Math.max(0, (Number.parseInt(params.get('page') ?? '', 10) || 1) - 1),
  };
}

export type UrlValues = ReturnType<typeof readUrl>;

/**
 * Filters and page numbers live in the URL, so they survive a reload and the back button, and can be shared.
 * Changing anything but the page goes back to the first page.
 */
export function useUrlState() {
  const [params, setParams] = useSearchParams();
  const { pathname } = useLocation();
  // While the data of the last change is loading, the next change has to build on that one, not on what is visible.
  const next = useNavigation().location;
  const leaving = next !== undefined && next.pathname !== pathname;
  const latest = () => new URLSearchParams(next && !leaving ? next.search : params);

  /** With `replace` the back button skips the state before the change. */
  const update = (changes: Record<string, string | number | null>, { replace = false } = {}) => {
    // It would call back the user from the page that is just opening.
    if (leaving) return;
    const changed = latest();
    if (!('page' in changes)) changed.delete('page');
    for (const [name, value] of Object.entries(changes)) {
      if (value === null || value === '') changed.delete(name);
      else changed.set(name, String(value));
    }
    setParams(changed, { preventScrollReset: true, replace });
  };

  /** Unlike [update], stays on the same page of the list. */
  const remove = (name: string) => {
    if (leaving) return;
    const changed = latest();
    changed.delete(name);
    setParams(changed, { preventScrollReset: true, replace: true });
  };

  const setPage = (page: number) => update({ page: page === 0 ? null : page + 1 });

  return { ...readUrl(params), update, remove, setPage };
}
