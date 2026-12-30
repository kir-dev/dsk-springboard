import { ExternalLink } from 'lucide-react';
import { Message, QueryView } from '@/components/states';
import { Button } from '@/components/ui/button';
import { useStatistics } from '../hooks/useStatistics';
import { embeddedAddress } from '../utils/embeddedAddress';

/** How many people have visited the site, as Plausible counts them. */
export function VisitorsPage() {
  const statistics = useStatistics();
  return (
    <section className="panel p-4 sm:p-6">
      <QueryView query={statistics}>
        {({ dashboardUrl }) => {
          const embedded = dashboardUrl && embeddedAddress(dashboardUrl);
          return (
            <>
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-lg font-bold">Látogatottság</h2>
                {dashboardUrl && (
                  <Button asChild variant="outline">
                    <a href={dashboardUrl} target="_blank" rel="noreferrer">
                      Megnyitás a Plausible-ben
                      <ExternalLink aria-hidden />
                    </a>
                  </Button>
                )}
              </div>
              {!dashboardUrl && (
                <Message title="A látogatók számlálása még nincs bekapcsolva">
                  Ehhez az oldalnak Plausible-fiók kell. Amint be van állítva, itt látszik, hányan jártak az oldalon.
                </Message>
              )}
              {dashboardUrl && !embedded && (
                <Message title="A statisztika a Plausible oldalán nyílik meg">Ott is be kell lépned.</Message>
              )}
              {embedded && (
                <iframe
                  title="Látogatottsági statisztika"
                  src={embedded}
                  className="h-[max(32rem,calc(100dvh-20rem))] w-full rounded-lg border"
                />
              )}
            </>
          );
        }}
      </QueryView>
    </section>
  );
}
