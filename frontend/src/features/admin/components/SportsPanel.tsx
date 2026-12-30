import { Pencil, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import type { Sport } from '@/api/types';
import { ConfirmButton } from '@/components/ConfirmButton';
import { fieldErrorsOf, FormField } from '@/components/FormField';
import { Message, QueryView } from '@/components/states';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useDeleteSport, useSaveSport, useSports } from '@/features/equipment/hooks/useSports';
import { FormDialog } from './FormDialog';

export function SportsPanel() {
  const sports = useSports();
  const deleteSport = useDeleteSport();
  const [edited, setEdited] = useState<Sport | 'new' | null>(null);

  return (
    <section className="panel p-4 sm:p-6">
      <div className="mb-2 flex items-center justify-between gap-3">
        <h2 className="text-lg font-bold">Sportok</h2>
        <Button variant="outline" size="sm" onClick={() => setEdited('new')}>
          <Plus aria-hidden />
          Új sport
        </Button>
      </div>
      <QueryView query={sports}>
        {(items) =>
          items.length === 0 ? (
            <Message title="Még nincs sport">Az első sportszerhez vegyél fel egyet.</Message>
          ) : (
            <ul className="divide-y">
              {items.map((sport) => (
                <li key={sport.id} className="flex items-center gap-1 py-1.5">
                  <span className="mr-auto min-w-0 break-words">{sport.name}</span>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`${sport.name} átnevezése`}
                    onClick={() => setEdited(sport)}
                  >
                    <Pencil aria-hidden />
                  </Button>
                  <ConfirmButton
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`${sport.name} törlése`}
                    question={`Törlöd ezt a sportot: ${sport.name}?`}
                    explanation="Csak akkor törölhető, ha nincs hozzá sportszer."
                    confirmLabel="Sport törlése"
                    onConfirm={() => deleteSport.mutateAsync(sport.id)}
                  >
                    <Trash2 aria-hidden />
                  </ConfirmButton>
                </li>
              ))}
            </ul>
          )
        }
      </QueryView>
      {edited && <SportDialog sport={edited === 'new' ? null : edited} onClose={() => setEdited(null)} />}
    </section>
  );
}

function SportDialog({ sport, onClose }: { sport: Sport | null; onClose: () => void }) {
  const [name, setName] = useState(sport?.name ?? '');
  const save = useSaveSport();
  return (
    <FormDialog
      title={sport ? 'Sport átnevezése' : 'Új sport'}
      pending={save.isPending}
      error={save.error}
      onSave={() => save.mutate({ id: sport?.id, name }, { onSuccess: onClose })}
      onClose={onClose}
    >
      <FormField label="Név" error={fieldErrorsOf(save.error).name}>
        {(control) => (
          <Input {...control} required maxLength={100} value={name} onChange={(event) => setName(event.target.value)} />
        )}
      </FormField>
    </FormDialog>
  );
}
