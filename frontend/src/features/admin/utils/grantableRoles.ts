import type { UserRole } from '@/api/types';
import { MANAGER_ROLES } from '@/auth/roles';

/** USER is missing, because everybody has it. */
export const GRANTABLE_ROLES: readonly UserRole[] = ['MEMBER', ...MANAGER_ROLES];

export const ROLE_DESCRIPTIONS: Partial<Record<UserRole, string>> = {
  MEMBER: 'A kör tagja. Ugyanazt teheti, mint bármelyik felhasználó.',
  EQUIPMENT_RENTER: 'Kezeli a leltárt és mindenki bérlését.',
  GYM_RENTER: 'Kezeli mindenki boxterem-foglalását.',
  BLOGGER: 'Híreket ír és szerkeszt.',
  ADMIN: 'Minden joga megvan, jogokat is adhat.',
};

export const holdsOffice = (roles: UserRole[]) => MANAGER_ROLES.some((role) => roles.includes(role));

/** Whoever gets an office becomes a member, too, and remains one without the office. The server does the same. */
export function changeRole(roles: UserRole[], role: UserRole, granted: boolean): UserRole[] {
  const next = granted ? [...roles, role] : roles.filter((other) => other !== role);
  return holdsOffice(next) && !next.includes('MEMBER') ? [...next, 'MEMBER'] : next;
}
