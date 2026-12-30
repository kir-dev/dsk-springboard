import type { LoginProvider } from '@/api/types';
import { ROLE_LABELS, titlesOf } from '@/auth/roles';
import { QueryView } from '@/components/states';
import { useMockLogin, useMockUsers } from '../hooks/useLogin';

/** Stands in for the page of AuthSCH or Google during local development. */
export function MockUserList({ provider }: { provider: LoginProvider }) {
  const users = useMockUsers();
  const login = useMockLogin();

  return (
    <section aria-label="Tesztfelhasználók" className="border-t pt-4">
      <h2 className="mb-2 text-sm font-semibold">Helyi fejlesztés: válassz tesztfelhasználót</h2>
      <QueryView query={users}>
        {(all) => (
          <ul className="space-y-1.5">
            {all
              .filter((user) => user.provider === provider)
              .map((user) => (
                <li key={user.key}>
                  <button
                    type="button"
                    disabled={login.isPending}
                    onClick={() => login.mutate(user.key)}
                    className="hover:border-primary hover:bg-accent focus-visible:ring-ring flex w-full items-baseline justify-between gap-3 rounded-md border px-3 py-2.5 text-left text-sm outline-none focus-visible:ring-2"
                  >
                    <span className="font-semibold">{user.displayName}</span>
                    <span className="text-muted-foreground">
                      {titlesOf(user.roles)
                        .map((role) => ROLE_LABELS[role])
                        .join(', ')}
                    </span>
                  </button>
                </li>
              ))}
          </ul>
        )}
      </QueryView>
    </section>
  );
}
