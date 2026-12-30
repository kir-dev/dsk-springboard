import { cn } from 'cn';

export const EQUIPMENT_LINKS = [
  { to: '/equipment', label: 'Összes sportszer' },
  { to: '/renting', label: 'Bérlés' },
];

/** A link of the header. */
export const linkStyle = (active: boolean) =>
  cn(
    'flex items-center gap-1.5 rounded-md px-3 py-2 text-[0.95rem] font-medium text-white outline-none hover:bg-white/10 focus-visible:ring-2 focus-visible:ring-white',
    active && 'bg-white/15',
  );
