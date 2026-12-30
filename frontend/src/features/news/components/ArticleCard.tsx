import { cn } from 'cn';
import { ChevronDown } from 'lucide-react';
import { useId, useRef, useState } from 'react';
import type { Article } from '@/api/types';
import { useIsCut } from '@/hooks/useIsCut';
import { ArticleMeta } from './ArticleMeta';

/** Shows the first three lines of the article, the rest opens in place. */
export function ArticleCard({ article }: { article: Article }) {
  const [open, setOpen] = useState(false);
  const text = useRef<HTMLParagraphElement>(null);
  const cut = useIsCut(text, !open, article.content);
  const titleId = useId();
  const textId = useId();

  return (
    <article className="panel p-5 sm:p-7" aria-labelledby={titleId}>
      <h2 id={titleId} className="text-xl font-bold break-words sm:text-2xl">
        {article.title}
      </h2>
      <p
        ref={text}
        id={textId}
        className={cn('mt-3 leading-relaxed break-words whitespace-pre-line', !open && 'line-clamp-3')}
      >
        {article.content}
      </p>
      {cut && (
        <button
          type="button"
          aria-expanded={open}
          aria-controls={textId}
          aria-describedby={titleId}
          onClick={() => setOpen(!open)}
          className="focus-visible:ring-ring mt-1 flex items-center gap-1 rounded-sm font-semibold outline-none focus-visible:ring-2"
        >
          {open ? 'Kevesebb' : 'Tovább'}
          <ChevronDown className={cn('size-4', open && 'rotate-180')} aria-hidden />
        </button>
      )}
      <div className="mt-5">
        <ArticleMeta article={article} />
      </div>
    </article>
  );
}
