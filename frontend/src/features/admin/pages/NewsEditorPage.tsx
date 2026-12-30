import { Pencil, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import type { Article } from '@/api/types';
import { ConfirmButton } from '@/components/ConfirmButton';
import { Button } from '@/components/ui/button';
import { ArticleMeta } from '@/features/news/components/ArticleMeta';
import { ADMIN_NEWS_SIZE, useDeleteArticle, useNews } from '@/features/news/hooks/useNews';
import { useUrlState } from '@/hooks/useUrlState';
import { ArticleDialog } from '../components/ArticleDialog';
import { ListPanel } from '../components/ListPanel';

export function NewsEditorPage() {
  const { page, setPage } = useUrlState();
  const news = useNews(page, ADMIN_NEWS_SIZE);
  const deleteArticle = useDeleteArticle();
  const [edited, setEdited] = useState<Article | 'new' | null>(null);

  return (
    <>
      <ListPanel
        title="Hírek"
        action={
          <Button onClick={() => setEdited('new')}>
            <Plus aria-hidden />
            Új hír
          </Button>
        }
        query={news}
        onPageChange={setPage}
        renderItem={(article) => (
          <li key={article.id} className="flex items-center gap-2 py-3">
            <div className="min-w-0 flex-1">
              <p className="font-semibold break-words">{article.title}</p>
              <ArticleMeta article={article} />
            </div>
            <Button
              variant="ghost"
              size="icon"
              aria-label={`Szerkesztés: ${article.title}`}
              onClick={() => setEdited(article)}
            >
              <Pencil aria-hidden />
            </Button>
            <ConfirmButton
              variant="ghost"
              size="icon"
              aria-label={`Törlés: ${article.title}`}
              question={`Törlöd ezt a hírt: ${article.title}?`}
              confirmLabel="Hír törlése"
              onConfirm={() => deleteArticle.mutateAsync(article.id)}
            >
              <Trash2 aria-hidden />
            </ConfirmButton>
          </li>
        )}
      />
      {edited && <ArticleDialog article={edited === 'new' ? null : edited} onClose={() => setEdited(null)} />}
    </>
  );
}
