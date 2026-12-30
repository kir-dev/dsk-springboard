/** Plausible only lets its shared links appear inside another page. For any other address the answer is null. */
export function embeddedAddress(dashboardUrl: string): string | null {
  const url = new URL(dashboardUrl);
  if (!url.pathname.startsWith('/share/')) return null;
  url.searchParams.set('embed', 'true');
  url.searchParams.set('theme', 'light');
  return url.toString();
}
