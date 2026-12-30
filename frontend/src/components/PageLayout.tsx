import type { ReactNode } from 'react';
import { cn } from 'cn';

interface Props {
  title: string;
  description?: ReactNode;
  /** Buttons next to the title. */
  actions?: ReactNode;
  /** Narrow suits texts and forms, wide suits grids and calendars. */
  width?: 'narrow' | 'wide';
  /** Less space under the title, for content that should fit in the window. */
  compact?: boolean;
  children: ReactNode;
}

const WIDTHS = { narrow: 'max-w-5xl', wide: 'max-w-7xl' };

/** The frame of every page: the title and the content under it. */
export function PageLayout({ title, description, actions, width = 'wide', compact, children }: Props) {
  const column = cn('mx-auto w-full px-4 sm:px-6', WIDTHS[width]);
  return (
    <>
      <title>{`${title} · Diák Sport Kör`}</title>
      <div className={cn(column, 'pt-6 pb-16 sm:pt-8')}>
        <div
          className={cn(
            'flex flex-wrap items-end justify-between gap-x-2 sm:gap-x-4',
            compact ? 'mb-3 gap-y-2' : 'mb-5 gap-y-4 sm:mb-6',
          )}
        >
          <div className="space-y-1">
            <h1 className="text-3xl font-extrabold tracking-tight [font-stretch:115%] sm:text-4xl">{title}</h1>
            {description && <p className="text-muted-foreground max-w-2xl text-pretty">{description}</p>}
          </div>
          {actions}
        </div>
        {children}
      </div>
    </>
  );
}
