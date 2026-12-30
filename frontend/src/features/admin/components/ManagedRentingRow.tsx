import type { ManagedRenting, RentingStatus } from '@/api/types';
import { ConfirmButton } from '@/components/ConfirmButton';
import { Button } from '@/components/ui/button';
import { RentingItems } from '@/features/renting/components/RentingItems';
import { RentingStatusBadges } from '@/features/renting/components/RentingStatusBadges';
import { useUpdateRentingStatus } from '@/features/renting/hooks/useRentings';
import { formatInstant, formatPeriod, toLocalPeriod } from '@/lib/time';
import { Contact } from './Contact';

/** What the button of a step says. The dangerous ones ask for a confirmation first. */
const STEPS: Partial<Record<RentingStatus, { label: string; question?: string; explanation?: string }>> = {
  ACCEPTED: { label: 'Elfogadás' },
  REJECTED: { label: 'Elutasítás', question: 'Elutasítod a kérést?' },
  ISSUED: { label: 'Kiadás' },
  RETURNED: { label: 'Visszavétel' },
  CANCELLED: {
    label: 'Visszavonás',
    question: 'Visszavonod az elfogadott bérlést?',
    explanation: 'A sportszerek felszabadulnak. Ezt később nem lehet visszacsinálni.',
  },
};

export function ManagedRentingRow({ item }: { item: ManagedRenting }) {
  const { renting, user, issuedBy, issuedAt, returnedBy, returnedAt, nextSteps } = item;
  const update = useUpdateRentingStatus();
  const history = [
    `Leadva: ${formatInstant(renting.createdAt)}`,
    issuedAt && `Kiadta: ${issuedBy?.displayName}, ${formatInstant(issuedAt)}`,
    returnedAt && `Visszavette: ${returnedBy?.displayName}, ${formatInstant(returnedAt)}`,
  ];

  return (
    <li className="box grid gap-3 md:grid-cols-[13rem_1fr]">
      <Contact user={user} />
      <div className="min-w-0 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="font-semibold">{formatPeriod(toLocalPeriod(renting))}</p>
          <RentingStatusBadges renting={renting} />
        </div>
        <RentingItems items={renting.items} />
        <div className="flex flex-wrap items-end justify-between gap-2">
          <p className="text-muted-foreground text-sm">{history.filter(Boolean).join(' · ')}</p>
          <div className="ml-auto flex gap-2">
            {nextSteps.map((status) => {
              const { label, question, explanation } = STEPS[status] ?? { label: status };
              const change = () => update.mutateAsync({ rentingId: renting.id, status });
              return question ? (
                <ConfirmButton
                  key={status}
                  size="sm"
                  variant="outline"
                  question={question}
                  explanation={explanation}
                  confirmLabel={label}
                  onConfirm={change}
                >
                  {label}
                </ConfirmButton>
              ) : (
                <Button
                  key={status}
                  size="sm"
                  disabled={update.isPending}
                  onClick={() => update.mutate({ rentingId: renting.id, status })}
                >
                  {label}
                </Button>
              );
            })}
          </div>
        </div>
      </div>
    </li>
  );
}
