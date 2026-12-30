import type { UserRole } from '@/api/types';
import { MANAGER_ROLES, ROLE_LABELS, titlesOf } from '@/auth/roles';
import { StatusBadge } from './StatusBadge';

/** The titles of a person, the offices are highlighted. */
export function RoleBadges({ roles }: { roles: UserRole[] }) {
  return (
    <span className="flex flex-wrap gap-1.5">
      {titlesOf(roles).map((role) => (
        <StatusBadge key={role} tone={MANAGER_ROLES.includes(role) ? 'info' : 'neutral'}>
          {ROLE_LABELS[role]}
        </StatusBadge>
      ))}
    </span>
  );
}
