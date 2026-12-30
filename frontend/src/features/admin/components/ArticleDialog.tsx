import { useState } from 'react';
import type { Article } from '@/api/types';
import { fieldErrorsOf, FormField } from '@/components/FormField';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { useSaveArticle } from '@/features/news/hooks/useNews';
import { FormDialog } from './FormDialog';

/** @param article null for a new one */
export function ArticleDialog({ article, onClose }: { article: Article | null; onClose: () => void }) {
  const [title, setTitle] = useState(article?.title ?? '');
  const [content, setContent] = useState(article?.content ?? '');
  const save = useSaveArticle();
  const errors = fieldErrorsOf(save.error);

  return (
    <FormDialog
      title={article ? 'Hír szerkesztése' : 'Új hír'}
      pending={save.isPending}
      error={save.error}
      onSave={() => save.mutate({ id: article?.id, title, content }, { onSuccess: onClose })}
      onClose={onClose}
    >
      <FormField label="Cím" error={errors.title}>
        {(control) => (
          <Input {...control} required maxLength={200} value={title} onChange={(event) => setTitle(event.target.value)} />
        )}
      </FormField>
      <FormField label="Szöveg" error={errors.content} hint="Az üres sorok megmaradnak.">
        {(control) => (
          <Textarea
            {...control}
            required
            rows={12}
            maxLength={20_000}
            value={content}
            onChange={(event) => setContent(event.target.value)}
          />
        )}
      </FormField>
    </FormDialog>
  );
}
