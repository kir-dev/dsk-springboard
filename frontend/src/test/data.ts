import type { Equipment, Renting, User, UserRole } from '@/api/types';

export const userWith = (...roles: UserRole[]): User => ({
  id: 'user-1',
  displayName: 'Teszt Elek',
  email: 'elek@example.com',
  provider: 'AUTHSCH',
  roles: ['USER', ...roles],
});

/** The server sends every role of an admin. */
export const ADMIN = userWith('MEMBER', 'EQUIPMENT_RENTER', 'GYM_RENTER', 'BLOGGER', 'ADMIN');

export const equipment = (changes: Partial<Equipment> = {}): Equipment => ({
  id: 'ball',
  name: 'Focilabda',
  description: 'Pumpát is adunk hozzá.',
  sport: { id: 'football', name: 'Labdarúgás' },
  count: 12,
  availableCount: null,
  imageUrl: null,
  thumbnailUrl: null,
  ...changes,
});

export const renting = (changes: Partial<Renting> = {}): Renting => ({
  id: 'renting-1',
  startTime: '2027-01-02T09:00:00Z',
  endTime: '2027-01-02T17:00:00Z',
  status: 'REQUESTED',
  createdAt: '2026-12-29T11:00:00Z',
  items: [{ equipmentId: 'ball', name: 'Focilabda', thumbnailUrl: null, count: 2 }],
  overdue: false,
  cancellable: true,
  ...changes,
});
