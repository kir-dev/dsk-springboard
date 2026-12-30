import { useId, useState } from 'react';
import type { ManagedUser, UserRole } from '@/api/types';
import { ROLE_LABELS } from '@/auth/roles';
import { useUser } from '@/auth/useUser';
import { Checkbox } from '@/components/ui/checkbox';
import { useUpdateRoles } from '../hooks/useUsers';
import { changeRole, GRANTABLE_ROLES, holdsOffice, ROLE_DESCRIPTIONS } from '../utils/grantableRoles';
import { FormDialog } from './FormDialog';

export function RolesDialog({ person, onClose }: { person: ManagedUser; onClose: () => void }) {
  const user = useUser();
  const [roles, setRoles] = useState(person.roles);
  const update = useUpdateRoles();
  const id = useId();

  /** Why the role cannot be taken away now. The server refuses it, too. */
  const lockOf = (role: UserRole) => {
    if (role === 'ADMIN' && person.id === user.id) return 'A saját admin jogodat nem veheted el.';
    if (role === 'MEMBER' && holdsOffice(roles)) return 'Aki felelős vagy admin, az mindig tag.';
    return null;
  };

  return (
    <FormDialog
      title="Jogok módosítása"
      description={person.displayName}
      pending={update.isPending}
      error={update.error}
      onSave={() => update.mutate({ userId: person.id, roles }, { onSuccess: onClose })}
      onClose={onClose}
    >
      <ul className="space-y-3">
        {GRANTABLE_ROLES.map((role) => {
          const lock = lockOf(role);
          return (
            <li key={role}>
              <label className="flex items-start gap-3">
                <Checkbox
                  className="mt-0.5"
                  checked={roles.includes(role)}
                  disabled={lock !== null}
                  aria-describedby={`${id}-${role}`}
                  onCheckedChange={(checked) => setRoles(changeRole(roles, role, checked === true))}
                />
                <span className="text-sm">
                  <span className="block font-semibold">{ROLE_LABELS[role]}</span>
                  <span id={`${id}-${role}`} className="text-muted-foreground">
                    {lock ?? ROLE_DESCRIPTIONS[role]}
                  </span>
                </span>
              </label>
            </li>
          );
        })}
      </ul>
    </FormDialog>
  );
}
