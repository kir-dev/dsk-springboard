const { VITE_PLAUSIBLE_DOMAIN: domain, VITE_PLAUSIBLE_SCRIPT: script } = import.meta.env;

/** Counts the visitors without cookies. Does nothing until the site has an id. */
export function startPlausible(): void {
  if (!domain) return;
  const element = document.createElement('script');
  element.defer = true;
  element.dataset.domain = domain;
  element.src = script || 'https://plausible.io/js/script.js';
  document.head.append(element);
}
