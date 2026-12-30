import { LogOut } from 'lucide-react';
import { type ReactNode, useId } from 'react';
import type { User } from '@/api/types';
import { logout } from '@/auth/logout';
import { PROVIDER_LABELS } from '@/auth/roles';
import { useUser } from '@/auth/useUser';
import { PageLayout } from '@/components/PageLayout';
import { RoleBadges } from '@/components/RoleBadges';
import { Button } from '@/components/ui/button';
import { EventLogPanel } from '@/features/eventlog/components/EventLogPanel';
import { OwnReservations } from '@/features/gymbooking/components/OwnReservations';
import { OwnRentings } from '@/features/renting/components/OwnRentings';

export function ProfilePage() {
  const user = useUser();

  return (
    <PageLayout
      title="Profil"
      actions={
        <Button variant="outline" onClick={() => void logout()}>
          <LogOut aria-hidden />
          Kilépés
        </Button>
      }
    >
      <div className="grid items-start gap-4 lg:grid-cols-2">
        <Section title="Adataim" className="lg:col-span-2">
          <PersonalData user={user} />
        </Section>
        <Section title="Boxterem-foglalásaim">
          <OwnReservations />
        </Section>
        <Section title="Bérléseim">
          <OwnRentings />
        </Section>
        <Section title="Eseménynapló" className="lg:col-span-2">
          <EventLogPanel />
        </Section>
      </div>
    </PageLayout>
  );
}

function PersonalData({ user }: { user: User }) {
  const data: [string, ReactNode][] = [
    ['Név', user.displayName],
    ['Jogkörök', <RoleBadges key="roles" roles={user.roles} />],
    ['E-mail-cím', user.email ?? 'Nincs megadva'],
    ['Belépés módja', PROVIDER_LABELS[user.provider]],
  ];
  return (
    <dl className="grid gap-x-8 gap-y-4 sm:grid-cols-2 lg:grid-cols-4">
      {data.map(([name, value]) => (
        <div key={name} className="min-w-0">
          <dt className="text-muted-foreground mb-0.5 text-sm">{name}</dt>
          <dd className="font-semibold break-words">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

function Section({ title, className, children }: { title: string; className?: string; children: ReactNode }) {
  const id = useId();
  return (
    <section aria-labelledby={id} className={className}>
      <div className="panel p-4 sm:p-6">
        <h2 id={id} className="mb-3 text-lg font-bold">
          {title}
        </h2>
        {children}
      </div>
    </section>
  );
}
