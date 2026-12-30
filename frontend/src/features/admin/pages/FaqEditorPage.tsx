import { ArrowDown, ArrowUp, Pencil, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import type { Faq } from '@/api/types';
import { ConfirmButton } from '@/components/ConfirmButton';
import { Message, QueryView } from '@/components/states';
import { Button } from '@/components/ui/button';
import { useDeleteFaq, useFaq, useReorderFaq } from '@/features/faq/hooks/useFaq';
import { FaqDialog } from '../components/FaqDialog';

export function FaqEditorPage() {
  const faq = useFaq();
  const reorder = useReorderFaq();
  const deleteFaq = useDeleteFaq();
  const [edited, setEdited] = useState<Faq | 'new' | null>(null);

  const swap = (items: Faq[], first: number) => {
    const ids = items.map((item) => item.id);
    ids.splice(first, 2, ids[first + 1]!, ids[first]!);
    reorder.mutate(ids);
  };

  return (
    <section className="panel p-4 sm:p-6">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-bold">Gyakran ismételt kérdések</h2>
        <Button onClick={() => setEdited('new')}>
          <Plus aria-hidden />
          Új kérdés
        </Button>
      </div>
      <QueryView query={faq}>
        {(items) => (
          <ol className="divide-y">
            {items.length === 0 && <Message title="Még nincs kérdés" />}
            {items.map((item, index) => (
              <li key={item.id} className="flex flex-wrap items-center gap-x-1 gap-y-2 py-3">
                <div className="min-w-0 flex-1 basis-72">
                  <p className="font-semibold break-words">{item.question}</p>
                  <p className="text-muted-foreground line-clamp-2 text-sm">{item.answer}</p>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`Feljebb: ${item.question}`}
                  disabled={index === 0 || reorder.isPending}
                  onClick={() => swap(items, index - 1)}
                >
                  <ArrowUp aria-hidden />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`Lejjebb: ${item.question}`}
                  disabled={index === items.length - 1 || reorder.isPending}
                  onClick={() => swap(items, index)}
                >
                  <ArrowDown aria-hidden />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`Szerkesztés: ${item.question}`}
                  onClick={() => setEdited(item)}
                >
                  <Pencil aria-hidden />
                </Button>
                <ConfirmButton
                  variant="ghost"
                  size="icon"
                  aria-label={`Törlés: ${item.question}`}
                  question="Törlöd ezt a kérdést?"
                  explanation={item.question}
                  confirmLabel="Kérdés törlése"
                  onConfirm={() => deleteFaq.mutateAsync(item.id)}
                >
                  <Trash2 aria-hidden />
                </ConfirmButton>
              </li>
            ))}
          </ol>
        )}
      </QueryView>
      {edited && <FaqDialog faq={edited === 'new' ? null : edited} onClose={() => setEdited(null)} />}
    </section>
  );
}
