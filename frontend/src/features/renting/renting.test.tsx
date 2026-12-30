import { screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { beforeEach, describe, expect, it } from 'vitest';
import type { Equipment } from '@/api/types';
import { equipment, renting, userWith } from '@/test/data';
import { renderApp } from '@/test/renderApp';
import { pageOf, problem, server } from '@/test/server';

const PERIOD = { start: { day: '2027-01-02', minutes: 600 }, end: { day: '2027-01-02', minutes: 1080 } };
const CART_KEY = 'dsk.cart.user-1';

const storeCart = (cart: object) => localStorage.setItem(CART_KEY, JSON.stringify(cart));
const cartPanel = () => screen.findByRole('region', { name: 'Kosár' });
const sendButton = () => screen.findByRole('button', { name: 'Bérlési kérés elküldése' });

/** The server knows these, and tells the free pieces only for a period. */
function stock(...items: Equipment[]) {
  server.use(
    http.get('/api/equipments', ({ request }) => {
      const hasPeriod = new URL(request.url).searchParams.has('start');
      return HttpResponse.json(
        pageOf(items.map((item) => ({ ...item, availableCount: hasPeriod ? item.availableCount : null }))),
      );
    }),
    http.get('/api/equipments/:id', ({ params }) => HttpResponse.json(items.find((item) => item.id === params.id))),
    http.get('/api/rentings/availability', ({ request }) => {
      const ids = new URL(request.url).searchParams.getAll('equipmentIds');
      return HttpResponse.json(items.filter((item) => ids.includes(item.id)));
    }),
  );
}

describe('renting page', () => {
  beforeEach(() => stock(equipment({ availableCount: 3 }), equipment({ id: 'tent', name: 'Sátor', availableCount: 0 })));

  // Tests: the page before a period is chosen.
  // Expected: only the number of all pieces is shown, and nothing can be put into the cart.
  it('needs a period first', async () => {
    renderApp('/renting', userWith());
    expect(await screen.findByRole('button', { name: 'Kosárba: Focilabda' })).toBeDisabled();
    expect(screen.getAllByText('Összesen 12 db')).toHaveLength(2);
    expect(await sendButton()).toBeDisabled();
  });

  // Tests: choosing a day in the calendar.
  // Expected: the period is complete, today cannot be chosen, and the free pieces appear.
  it('shows the free pieces of the chosen period', async () => {
    const { actions } = renderApp('/renting', userWith());
    await actions.click(await screen.findByLabelText('Kezdés'));
    const days = await screen.findByRole('grid');
    expect(within(days).getByRole('button', { name: /december 30/ })).toBeDisabled();
    await actions.click(within(days).getByRole('button', { name: /december 31/ }));

    expect(await screen.findByText('3 szabad')).toBeVisible();
    expect(screen.getByText('Nincs szabad')).toBeVisible();
    expect(within(screen.getByLabelText('Kezdés időpontja')).getAllByText('10:00')[0]).toBeVisible();
    expect(screen.getByRole('button', { name: 'Kosárba: Sátor' })).toBeDisabled();
  });

  // Tests: putting two pieces into the cart and sending the request.
  // Expected: the server gets the period in UTC with the items, and the cart becomes empty.
  it('sends the cart', async () => {
    storeCart({ period: PERIOD, items: [] });
    let sent: unknown;
    server.use(
      http.post('/api/rentings', async ({ request }) => {
        sent = await request.json();
        return HttpResponse.json(renting(), { status: 201 });
      }),
    );
    const { actions } = renderApp('/renting', userWith());
    await actions.click(await screen.findByRole('button', { name: 'Kosárba: Focilabda' }));
    const panel = await cartPanel();
    await actions.click(await within(panel).findByRole('button', { name: 'Eggyel több' }));
    await waitFor(async () => expect(await sendButton()).toBeEnabled());
    await actions.click(await sendButton());

    expect(await screen.findByText('Elküldtük a bérlési kérést.')).toBeInTheDocument();
    expect(sent).toEqual({
      startTime: '2027-01-02T09:00:00.000Z',
      endTime: '2027-01-02T17:00:00.000Z',
      items: [{ equipmentId: 'ball', count: 2 }],
    });
    expect(within(panel).getByText(/Még üres/)).toBeVisible();
    expect(JSON.parse(localStorage.getItem(CART_KEY)!).items).toEqual([]);
  });

  // Tests: a request that is refused, because somebody else was faster.
  // Expected: the reason is shown, and the cart stays.
  it('keeps the cart when sending fails', async () => {
    storeCart({ period: PERIOD, items: [{ equipmentId: 'ball', count: 2 }] });
    server.use(http.post('/api/rentings', () => problem(409, 'Nincs elég szabad darab.')));
    const { actions } = renderApp('/renting', userWith());
    await waitFor(async () => expect(await sendButton()).toBeEnabled());
    await actions.click(await sendButton());
    expect(await screen.findByText('Nincs elég szabad darab.')).toBeInTheDocument();
    expect(within(await cartPanel()).getByText('Focilabda')).toBeVisible();
  });

  // Tests: a cart from an earlier visit, with too many, sold out and deleted items.
  // Expected: each of them is marked with the reason, and the request cannot be sent.
  it('checks a stored cart again', async () => {
    storeCart({
      period: PERIOD,
      items: [
        { equipmentId: 'ball', count: 5 },
        { equipmentId: 'tent', count: 1 },
        { equipmentId: 'deleted', count: 1 },
      ],
    });
    renderApp('/renting', userWith());
    const panel = await cartPanel();
    expect(await within(panel).findByText('Erre az időszakra csak 3 db szabad.')).toBeVisible();
    expect(within(panel).getByText('Erre az időszakra nincs belőle szabad.')).toBeVisible();
    expect(within(panel).getByText(/már nem bérelhető/)).toBeVisible();
    expect(await sendButton()).toBeDisabled();
  });

  // Tests: a cart whose period has already begun.
  // Expected: a warning, the items stay, and nothing can be sent.
  it('marks an expired period', async () => {
    const day = '2026-12-30';
    storeCart({
      period: { start: { day, minutes: 1200 }, end: { day, minutes: 1260 } },
      items: [{ equipmentId: 'ball', count: 1 }],
    });
    renderApp('/renting', userWith());
    expect(await screen.findByText(/Ez az időszak már nem foglalható/)).toBeVisible();
    expect(await within(await cartPanel()).findByText('Focilabda')).toBeVisible();
    expect(await sendButton()).toBeDisabled();
  });

  // Tests: coming from the "Bérlés" button of the equipment list.
  // Expected: the equipment stands out above the list, and can be put away.
  it('highlights the chosen equipment', async () => {
    const { actions, router } = renderApp('/renting?equipment=ball', userWith());
    const chosen = await screen.findByRole('region', { name: 'Kiválasztott sportszer' });
    expect(within(chosen).getByText('Focilabda')).toBeVisible();
    await actions.click(within(chosen).getByRole('button', { name: 'Kiválasztás megszüntetése' }));
    await waitFor(() => expect(router.state.location.search).toBe(''));
    expect(chosen).not.toBeInTheDocument();
  });

  // Tests: the cart of another user of the same browser.
  // Expected: it is not visible.
  it('has a separate cart for every user', async () => {
    localStorage.setItem('dsk.cart.user-2', JSON.stringify({ period: PERIOD, items: [{ equipmentId: 'ball', count: 1 }] }));
    renderApp('/renting', userWith());
    expect(await within(await cartPanel()).findByText(/Még üres/)).toBeVisible();
  });
});
