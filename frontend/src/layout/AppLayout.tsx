import { cn } from 'cn';
import { useEffect, useState } from 'react';
import { type Location, Outlet, ScrollRestoration, useNavigation } from 'react-router-dom';
import { Footer } from './Footer';
import { Header } from './Header';

const SLOW_MS = 400;

/** Usually the next page is there at once, then nothing should change until it appears. */
function useSlowNavigation(): boolean {
  const loading = useNavigation().state === 'loading';
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    if (!loading) return;
    const timer = setTimeout(() => setSlow(true), SLOW_MS);
    return () => {
      clearTimeout(timer);
      setSlow(false);
    };
  }, [loading]);
  return slow;
}

/**
 * Every page opened by its address gets the key "default", so a new page would start where the last one was scrolled.
 * The path keeps them apart.
 */
const scrollKey = ({ key, pathname }: Location) => (key === 'default' ? pathname : key);

export function AppLayout() {
  const slow = useSlowNavigation();
  return (
    <div className={cn('flex min-h-dvh flex-col', slow && 'cursor-progress')}>
      <a
        href="#content"
        className="sr-only z-50 rounded-md bg-white px-4 py-2 focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Ugrás a tartalomhoz
      </a>
      <Header />
      <main id="content" tabIndex={-1} className="flex-1 outline-none">
        <Outlet />
      </main>
      <Footer />
      <ScrollRestoration getKey={scrollKey} />
    </div>
  );
}
