import { screen, waitFor } from '@testing-library/react';
import { delay, http, HttpResponse } from 'msw';
import { beforeEach, describe, expect, it } from 'vitest';
import { equipment } from '@/test/data';
import { choose } from '@/test/choose';
import { renderApp } from '@/test/renderApp';
import { pageOf, problem, server } from '@/test/server';

let lastQuery: Record<string, string>;

describe('equipment page', () => {
  beforeEach(() => {
    server.use(
      http.get('/api/sports', () => HttpResponse.json([{ id: 'football', name: 'Labdarúgás' }])),
      http.get('/api/equipments', ({ request }) => {
        lastQuery = Object.fromEntries(new URL(request.url).searchParams);
        return HttpResponse.json(
          pageOf([equipment()], { page: Number(lastQuery.page), totalPages: 3, totalElements: 30 }),
        );
      }),
    );
  });

  // Tests: searching, filtering, sorting and paging one after the other.
  // Expected: the server gets all of them, they are in the URL, and a new filter goes back to the first page.
  it('filters on the server and keeps it in the URL', async () => {
    const { actions, router } = renderApp('/equipment');
    await actions.click(await screen.findByRole('button', { name: 'Következő' }));
    await waitFor(() => expect(router.state.location.search).toBe('?page=2'));

    await actions.type(screen.getByRole('searchbox', { name: 'Keresés név szerint' }), 'labda{Enter}');
    await choose(actions, screen.getByLabelText('Sport'), 'Labdarúgás');
    await choose(actions, screen.getByLabelText('Sorrend'), 'Fordított ABC sorrendben');
    await waitFor(() =>
      expect(lastQuery).toEqual({ q: 'labda', sportId: 'football', sort: 'NAME_DESC', page: '0', size: '12' }),
    );
    expect(router.state.location.search).toBe('?q=labda&sport=football&sort=NAME_DESC');
  });

  // Tests: opening a filtered address directly, and going back with the browser.
  // Expected: the fields show the filter, and follow the history.
  it('restores the filter from the URL', async () => {
    const { actions, router } = renderApp('/equipment?q=labda&page=3');
    const search = await screen.findByRole('searchbox', { name: 'Keresés név szerint' });
    expect(search).toHaveValue('labda');
    await waitFor(() => expect(lastQuery).toMatchObject({ q: 'labda', page: '2' }));
    await choose(actions, screen.getByLabelText('Sport'), 'Labdarúgás');
    await waitFor(() => expect(router.state.location.search).toBe('?q=labda&sport=football'));
    await actions.clear(search);
    await waitFor(() => expect(router.state.location.search).toBe('?sport=football'));
    await router.navigate(-1);
    await waitFor(() => expect(search).toHaveValue('labda'));
  });

  // Tests: typing without Enter, with a server that answers slowly, then going on typing while it works.
  // Expected: the list follows the text, the field keeps every letter, and the back button does not step through them.
  it('searches while typing', async () => {
    const asked: string[] = [];
    server.use(
      http.get('/api/faq', () => HttpResponse.json([])),
      http.get('/api/equipments', async ({ request }) => {
        const q = new URL(request.url).searchParams.get('q') ?? '';
        asked.push(q);
        await delay(100);
        return HttpResponse.json(pageOf([equipment({ name: `Találat: ${q}` })]));
      }),
    );
    const { actions, router } = renderApp('/faq');
    await screen.findByRole('heading', { name: 'Gyakran ismételt kérdések' });
    await router.navigate('/equipment');
    const search = await screen.findByRole('searchbox', { name: 'Keresés név szerint' });

    await actions.type(search, 'fo');
    await waitFor(() => expect(asked).toContain('fo'));
    await actions.type(search, 'ci');
    expect(await screen.findByRole('button', { name: 'Találat: foci' })).toBeVisible();
    expect(search).toHaveValue('foci');
    expect(search).toHaveFocus();
    expect(asked).toEqual(['', 'fo', 'foci']);
    await router.navigate(-1);
    await waitFor(() => expect(router.state.location.pathname).toBe('/faq'));
  });

  // Tests: choosing a sport right after typing, before the search has started.
  // Expected: both filters are applied.
  it('keeps the search when another filter follows at once', async () => {
    const { actions, router } = renderApp('/equipment');
    await actions.type(await screen.findByRole('searchbox', { name: 'Keresés név szerint' }), 'labda');
    await choose(actions, screen.getByLabelText('Sport'), 'Labdarúgás');
    await waitFor(() => expect(router.state.location.search).toBe('?q=labda&sport=football'));
    await waitFor(() => expect(lastQuery).toMatchObject({ q: 'labda', sportId: 'football' }));
  });

  // Tests: clicking a card.
  // Expected: the description opens in a dialog, and the renting button leads to the renting page.
  it('opens the details', async () => {
    const { actions } = renderApp('/equipment');
    await actions.click(await screen.findByRole('button', { name: 'Focilabda' }));
    expect(await screen.findByRole('dialog', { name: 'Focilabda' })).toHaveTextContent('Pumpát is adunk hozzá.');
    await actions.keyboard('{Escape}');
    expect(screen.getByRole('link', { name: 'Bérlés: Focilabda' })).toHaveAttribute('href', '/renting?equipment=ball');
  });

  // Tests: an empty result and a failing server.
  // Expected: a message for both, and the second one can be tried again.
  it('explains empty and failed lists', async () => {
    server.use(http.get('/api/equipments', () => HttpResponse.json(pageOf([]))));
    const { actions } = renderApp('/equipment');
    expect(await screen.findByText('Nincs találat')).toBeVisible();

    server.use(http.get('/api/equipments', () => problem(500, 'Váratlan hiba történt.')));
    await choose(actions, await screen.findByLabelText('Sport'), 'Labdarúgás');
    const retry = await screen.findByRole('button', { name: 'Újrapróbálom' });
    server.use(http.get('/api/equipments', () => HttpResponse.json(pageOf([equipment()]))));
    await actions.click(retry);
    expect(await screen.findByRole('button', { name: 'Focilabda' })).toBeVisible();
  });
});
