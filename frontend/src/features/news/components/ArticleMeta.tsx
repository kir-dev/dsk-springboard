import { CalendarDays, Pencil, UserRound } from 'lucide-react';
import type { Article } from '@/api/types';
import { formatInstant } from '@/lib/time';

/** Who wrote the article and when, and the time of the last change if there was any. */
export function ArticleMeta({ article }: { article: Article }) {
  return (
    <ul className="text-muted-foreground flex flex-wrap gap-x-8 gap-y-1.5 text-sm [&_li]:flex [&_li]:items-center [&_li]:gap-2 [&_svg]:size-4 [&_svg]:shrink-0">
      <li>
        <UserRound aria-hidden />
        <span className="sr-only">Szerző: </span>
        {article.authorName}
      </li>
      <li>
        <CalendarDays aria-hidden />
        <span className="sr-only">Közzétéve: </span>
        <time dateTime={article.createdAt}>{formatInstant(article.createdAt)}</time>
      </li>
      {article.editedAt && (
        <li>
          <Pencil aria-hidden />
          <span>
            Szerkesztve: <time dateTime={article.editedAt}>{formatInstant(article.editedAt)}</time>
          </span>
        </li>
      )}
    </ul>
  );
}
