import { cn } from 'cn';
import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '@/auth/useAuth';
import { PageLayout } from '@/components/PageLayout';
import { SECTIONS } from '../utils/sections';

const tabStyle =
  'text-foreground hover:bg-accent focus-visible:ring-ring rounded-md px-3.5 py-2 text-sm font-semibold whitespace-nowrap outline-none focus-visible:ring-2';

export function AdminLayout() {
  const { hasRole } = useAuth();
  return (
    <PageLayout title="Kezelés" description="Csak azt látod, amihez jogod van.">
      <nav aria-label="Kezelőfelület" className="panel mb-4 flex flex-wrap gap-1 p-1.5">
        {SECTIONS.filter(({ role }) => hasRole(role)).map(({ path, label }) => (
          <NavLink
            key={path}
            to={path}
            className={({ isActive }) => cn(tabStyle, isActive && 'bg-primary hover:bg-primary text-white')}
          >
            {label}
          </NavLink>
        ))}
      </nav>
      <Outlet />
    </PageLayout>
  );
}
