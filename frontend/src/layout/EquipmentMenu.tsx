import { cn } from 'cn';
import { ChevronDown } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { EQUIPMENT_LINKS, linkStyle } from './links';

/** Opens when the mouse is over it. Without a mouse the button opens and closes it. */
export function EquipmentMenu() {
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const hovered = useRef(false);
  const menu = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);

  useEffect(() => setOpen(false), [location.key]);
  useEffect(() => {
    if (!open) return;
    const closeFromOutside = (event: PointerEvent) => {
      if (!menu.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', closeFromOutside);
    return () => document.removeEventListener('pointerdown', closeFromOutside);
  }, [open]);

  const hover = (over: boolean) => {
    hovered.current = over;
    setOpen(over);
  };

  return (
    <div
      ref={menu}
      className="relative"
      onPointerEnter={(event) => event.pointerType === 'mouse' && hover(true)}
      onPointerLeave={(event) => event.pointerType === 'mouse' && hover(false)}
      onBlur={(event) => {
        if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
      onKeyDown={(event) => {
        if (event.key !== 'Escape' || !open) return;
        setOpen(false);
        button.current?.focus();
      }}
    >
      <button
        ref={button}
        type="button"
        aria-expanded={open}
        aria-controls="equipment-menu"
        // A click must not close what the mouse has just opened.
        onClick={() => setOpen(hovered.current || !open)}
        className={cn(linkStyle(EQUIPMENT_LINKS.some(({ to }) => location.pathname === to)), open && 'bg-white/15')}
      >
        Sportszerek
        <ChevronDown className={cn('size-4', open && 'rotate-180')} aria-hidden />
      </button>
      {/* The padding belongs to the menu, so the mouse does not leave it on the way down. */}
      <div id="equipment-menu" hidden={!open} className="absolute top-full left-0 pt-1.5">
        <ul className="bg-popover text-popover-foreground min-w-48 rounded-md border p-1 shadow-md">
          {EQUIPMENT_LINKS.map(({ to, label }) => (
            <li key={to}>
              <NavLink
                to={to}
                onClick={() => setOpen(false)}
                className="hover:bg-accent focus-visible:ring-ring block rounded-sm px-3 py-2 text-[0.95rem] outline-none focus-visible:ring-2"
              >
                {label}
              </NavLink>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
