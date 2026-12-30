import { useState } from 'react';
import type { Faq } from '@/api/types';
import { fieldErrorsOf, FormField } from '@/components/FormField';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { useSaveFaq } from '@/features/faq/hooks/useFaq';
import { FormDialog } from './FormDialog';

/** @param faq null for a new one */
export function FaqDialog({ faq, onClose }: { faq: Faq | null; onClose: () => void }) {
  const [question, setQuestion] = useState(faq?.question ?? '');
  const [answer, setAnswer] = useState(faq?.answer ?? '');
  const save = useSaveFaq();
  const errors = fieldErrorsOf(save.error);

  return (
    <FormDialog
      title={faq ? 'Kérdés szerkesztése' : 'Új kérdés'}
      description={faq ? undefined : 'A lista végére kerül, utána áthelyezheted.'}
      pending={save.isPending}
      error={save.error}
      onSave={() => save.mutate({ id: faq?.id, question, answer }, { onSuccess: onClose })}
      onClose={onClose}
    >
      <FormField label="Kérdés" error={errors.question}>
        {(control) => (
          <Input
            {...control}
            required
            maxLength={300}
            value={question}
            onChange={(event) => setQuestion(event.target.value)}
          />
        )}
      </FormField>
      <FormField label="Válasz" error={errors.answer}>
        {(control) => (
          <Textarea
            {...control}
            required
            rows={7}
            maxLength={5_000}
            value={answer}
            onChange={(event) => setAnswer(event.target.value)}
          />
        )}
      </FormField>
    </FormDialog>
  );
}
