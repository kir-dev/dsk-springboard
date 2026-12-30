import { useEffect } from 'react';
import { useRouteError } from 'react-router-dom';
import { PageLayout } from '@/components/PageLayout';
import { ErrorState } from '@/components/states';

/** Shown when a page crashes, or when its code cannot be downloaded (for example after a new release). */
export function RouteErrorPage() {
  const error = useRouteError();
  useEffect(() => console.error(error), [error]);

  return (
    <PageLayout title="Hiba történt" width="narrow">
      <div className="panel">
        <ErrorState error={error} onRetry={() => window.location.reload()} />
      </div>
    </PageLayout>
  );
}
