import { useState } from 'react';
import type { ManagedUser } from '@/api/types';
import { PROVIDER_LABELS, ROLE_LABELS } from '@/auth/roles';
import { RoleBadges } from '@/components/RoleBadges';
import { SearchForm } from '@/components/SearchForm';
import { Button } from '@/components/ui/button';
import { Select } from '@/components/Select';
import { useUrlState } from '@/hooks/useUrlState';
import { formatInstant } from '@/lib/time';
import { Contact } from '../components/Contact';
import { ListPanel } from '../components/ListPanel';
import { RolesDialog } from '../components/RolesDialog';
import { useUsers } from '../hooks/useUsers';
import { userFilterOf } from '../utils/filters';
import { GRANTABLE_ROLES } from '../utils/grantableRoles';

export function UsersPage() {
  const url = useUrlState();
  const filter = userFilterOf(url);
  const users = useUsers(filter);
  const [edited, setEdited] = useState<ManagedUser | null>(null);

  return (
    <>
      <ListPanel
        title="Felhasználók"
        filters={
          <>
            <Select
              aria-label="Jogkör"
              value={filter.role ?? ''}
              options={[
                { value: '', label: 'Minden jogkör' },
                ...GRANTABLE_ROLES.map((role) => ({ value: role, label: ROLE_LABELS[role] })),
              ]}
              onChange={(role) => url.update({ role })}
            />
            <SearchForm
              label="Név vagy e-mail-cím"
              value={filter.q}
              onSearch={(next) => url.update({ q: next })}
              className="min-w-56 flex-1"
            />
          </>
        }
        query={users}
        onPageChange={url.setPage}
        renderItem={(person) => (
          <li key={person.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3">
            <div className="min-w-52 flex-1">
              <Contact user={person} />
            </div>
            <div className="flex-1 basis-60">
              <RoleBadges roles={person.roles} />
            </div>
            <p className="text-muted-foreground basis-52 text-sm">
              {PROVIDER_LABELS[person.provider]}, utoljára itt: {formatInstant(person.lastLoginAt)}
            </p>
            <Button
              size="sm"
              variant="outline"
              aria-label={`Jogok módosítása: ${person.displayName}`}
              onClick={() => setEdited(person)}
            >
              Jogok
            </Button>
          </li>
        )}
      />
      {edited && <RolesDialog person={edited} onClose={() => setEdited(null)} />}
    </>
  );
}
