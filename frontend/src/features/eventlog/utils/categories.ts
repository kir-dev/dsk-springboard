import type { EventCategory } from '@/api/types';

/** In the order of the filter. */
export const CATEGORY_LABELS: Record<EventCategory, string> = {
  RENTING: 'Bérlés',
  GYM: 'Boxterem',
  EQUIPMENT: 'Leltár',
  NEWS: 'Hírek',
  FAQ: 'Gy.I.K.',
  USER: 'Jogok',
  LOGIN: 'Belépés',
};

export const CATEGORIES = Object.keys(CATEGORY_LABELS) as EventCategory[];
