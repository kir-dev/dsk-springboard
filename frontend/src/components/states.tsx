import type { UseQueryResult } from '@tanstack/react-query';
import { LoaderCircle } from 'lucide-react';
import type { ReactNode } from 'react';
import { errorMessage } from '@/api/client';
import { Button } from '@/components/ui/button';

/** Stays hidden for a moment, so it does not flash when the answer comes quickly. */
export function LoadingState() {
  return (
    <div role="status" className="late text-muted-foreground flex items-center justify-center gap-2 py-16 text-sm">
      <LoaderCircle className="size-5 animate-spin" aria-hidden />
      Betöltés…
    </div>
  );
}

/** Says something instead of the usual content, for example that a list is empty. */
export function Message({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center gap-2 px-4 py-12 text-center">
      <p className="text-lg font-semibold">{title}</p>
      {children && <div className="text-muted-foreground text-sm">{children}</div>}
      {action && <div className="mt-3">{action}</div>}
    </div>
  );
}

export function ErrorState({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  return (
    <div role="alert">
      <Message
        title="Ezt most nem sikerült betölteni"
        action={
          onRetry && (
            <Button variant="outline" onClick={onRetry}>
              Újrapróbálom
            </Button>
          )
        }
      >
        {errorMessage(error)}
      </Message>
    </div>
  );
}

/** Shows the result of a query, or what is known about it until then. */
export function QueryView<T>({ query, children }: { query: UseQueryResult<T>; children: (data: T) => ReactNode }) {
  if (query.data !== undefined) return children(query.data);
  if (query.isError) return <ErrorState error={query.error} onRetry={() => void query.refetch()} />;
  return <LoadingState />;
}
