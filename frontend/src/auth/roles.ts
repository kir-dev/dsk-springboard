import type { LoginProvider, UserRole } from '@/api/types';

export const ROLE_LABELS: Record<UserRole, string> = {
  USER: 'felhasználó',
  MEMBER: 'tag',
  EQUIPMENT_RENTER: 'sporteszköz felelős',
  GYM_RENTER: 'gym felelős',
  BLOGGER: 'hír felelős',
  ADMIN: 'admin',
};

/** The offices, each of them manages something. Whoever holds one is a member of the club, too. */
export const MANAGER_ROLES: UserRole[] = ['EQUIPMENT_RENTER', 'GYM_RENTER', 'BLOGGER', 'ADMIN'];

/** Everybody is a USER, so it is only worth showing if there is nothing else. */
export function titlesOf(roles: UserRole[]): UserRole[] {
  const titles = roles.filter((role) => role !== 'USER');
  return titles.length > 0 ? titles : ['USER'];
}

export const PROVIDER_LABELS: Record<LoginProvider, string> = {
  AUTHSCH: 'AuthSCH',
  GOOGLE: 'Google',
};
