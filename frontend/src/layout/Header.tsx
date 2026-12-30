import { cn } from 'cn';
import { CircleUserRound, LogIn, Menu, X } from 'lucide-react';
import { type ReactNode, useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { MANAGER_ROLES } from '@/auth/roles';
import { useAuth } from '@/auth/useAuth';
import { loginPath } from '@/auth/returnPath';
import { EquipmentMenu } from './EquipmentMenu';
import { EQUIPMENT_LINKS, linkStyle } from './links';

const accountStyle =
  'text-foreground flex items-center justify-center gap-2 rounded-md bg-white px-4 py-2 text-[0.95rem] font-semibold outline-none hover:bg-blue-100 focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-navy';

function HeaderLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <NavLink to={to} className={({ isActive }) => linkStyle(isActive)}>
      {children}
    </NavLink>
  );
}

function AccountLink() {
  const { user, query } = useAuth();
  const location = useLocation();
  // Neither is shown until it is known which one is right.
  if (query.isPending) return <span className="min-w-28" />;
  if (user) {
    return (
      <Link to="/profile" className={accountStyle}>
        <CircleUserRound className="size-4" aria-hidden />
        Profil
      </Link>
    );
  }
  const address = location.pathname + location.search;
  return (
    <Link to={location.pathname === '/login' ? address : loginPath(address)} className={accountStyle}>
      <LogIn className="size-4" aria-hidden />
      Belépés
    </Link>
  );
}

function Brand() {
  return (
    <Link
      to="/"
      className="flex items-center gap-2.5 rounded-md text-lg font-extrabold tracking-tight whitespace-nowrap text-white outline-none [font-stretch:115%] focus-visible:ring-2 focus-visible:ring-white"
    >
      <svg viewBox="0 0 26 20" className="h-5 w-auto" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
        <rect x="1" y="1" width="24" height="18" rx="2" />
        <path d="M13 1v18" />
        <circle cx="13" cy="10" r="4" />
      </svg>
      Diák Sport Kör
    </Link>
  );
}

export function Header() {
  const { hasRole } = useAuth();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [pathname]);

  const pages = (
    <>
      <HeaderLink to="/gym">Boxterem</HeaderLink>
      <HeaderLink to="/faq">Gy.I.K.</HeaderLink>
      {MANAGER_ROLES.some(hasRole) && <HeaderLink to="/admin">Kezelés</HeaderLink>}
    </>
  );

  return (
    <header
      className="bg-navy sticky top-0 z-40 border-b border-white/15 text-white"
      onKeyDown={(event) => event.key === 'Escape' && setOpen(false)}
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
        <Brand />
        <nav aria-label="Fő menü" className="hidden items-center gap-1 md:flex">
          <EquipmentMenu />
          {pages}
          <span className="w-2" />
          <AccountLink />
        </nav>
        <button
          type="button"
          className={cn(linkStyle(false), 'md:hidden')}
          aria-expanded={open}
          aria-controls="mobile-menu"
          aria-label={open ? 'Menü bezárása' : 'Menü megnyitása'}
          onClick={() => setOpen(!open)}
        >
          {open ? <X className="size-6" aria-hidden /> : <Menu className="size-6" aria-hidden />}
        </button>
      </div>
      {open && (
        <nav
          id="mobile-menu"
          aria-label="Fő menü"
          className="flex max-h-[calc(100dvh-4rem)] flex-col gap-1 overflow-y-auto border-t border-white/15 px-4 py-3 md:hidden"
        >
          <p className="px-3 pt-1 text-sm">Sportszerek</p>
          <div className="mb-1 ml-3 flex flex-col gap-1 border-l border-white/20 pl-2">
            {EQUIPMENT_LINKS.map(({ to, label }) => (
              <HeaderLink key={to} to={to}>
                {label}
              </HeaderLink>
            ))}
          </div>
          {pages}
          <div className="mt-2 grid">
            <AccountLink />
          </div>
        </nav>
      )}
    </header>
  );
}
