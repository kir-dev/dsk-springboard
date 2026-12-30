import type { UserRole } from '@/api/types';

/** The pages of the management area, with the role each of them needs. */
export const SECTIONS: { path: string; label: string; role: UserRole }[] = [
  { path: 'rentings', label: 'Bérlések', role: 'EQUIPMENT_RENTER' },
  { path: 'equipment', label: 'Leltár', role: 'EQUIPMENT_RENTER' },
  { path: 'gym', label: 'Boxterem', role: 'GYM_RENTER' },
  { path: 'news', label: 'Hírek', role: 'BLOGGER' },
  { path: 'faq', label: 'Gy.I.K.', role: 'ADMIN' },
  { path: 'users', label: 'Felhasználók', role: 'ADMIN' },
  { path: 'visitors', label: 'Látogatottság', role: 'ADMIN' },
];
