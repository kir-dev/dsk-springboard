import { screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';
import type { GymSlot } from '@/api/types';
import { userWith } from '@/test/data';
import { choose } from '@/test/choose';
import { renderApp } from '@/test/renderApp';
import { problem, server } from '@/test/server';

const OWN: GymSlot = {
  title: 'Kezdő edzés',
  startTime: '2026-12-31T17:00:00Z',
  endTime: '2026-12-31T19:00:00Z',
  own: true,
  reservationId: 'own-1',
};
const FOREIGN: GymSlot = {
  title: 'Zsákolás',
  startTime: '2027-01-02T09:00:00Z',
  endTime: '2027-01-02T11:00:00Z',
  own: false,
};

const RULES = {
  openTime: '08:00:00',
  closeTime: '00:00:00',
  stepMinutes: 30,
  maxDurationMinutes: 240,
  firstBookableDay: '2026-12-31',
  lastBookableDay: '2027-01-13',
};

/** The bookings can be changed by the test, like on a real server. */
function calendar(slots: GymSlot[], firstBookableDay = '2026-12-31') {
  server.use(
    http.get('/api/gym-reservations/calendar', ({ request }) =>
      HttpResponse.json({
        from: new URL(request.url).searchParams.get('from'),
        rules: { ...RULES, firstBookableDay },
        slots,
      }),
    ),
  );
}

describe('gym page', () => {
  // Tests: the calendar of a member.
  // Expected: Monday to Sunday, every booking with its title, only the own one can be clicked.
  it('shows the week', async () => {
    calendar([OWN, FOREIGN]);
    renderApp('/gym', userWith());
    expect(await screen.findByRole('button', { name: /december 28.*hétfő/ })).toBeVisible();
    expect(screen.getByRole('button', { name: /január 3.*vasárnap/ })).toBeVisible();
    expect(screen.getByRole('button', { name: /^Saját foglalás/ })).toBeVisible();
    expect(screen.getByText('Kezdő edzés')).toBeVisible();
    expect(screen.getByText('Zsákolás')).toBeVisible();
    expect(screen.queryByRole('button', { name: /Zsákolás/ })).not.toBeInTheDocument();
  });

  // Tests: the calendar of a guest, who then goes to log in.
  // Expected: the title of the booking is there but no form, and the login leads back to the same week.
  it('shows the calendar to guests', async () => {
    calendar([FOREIGN]);
    server.use(http.get('/api/auth/options', () => HttpResponse.json({ mockLogin: true, providers: [] })));
    const { actions, router } = renderApp('/gym');
    expect(await screen.findByText('Zsákolás')).toBeVisible();
    expect(screen.queryByLabelText('Kezdés')).not.toBeInTheDocument();
    await actions.click(screen.getByRole('link', { name: 'Belépés a foglaláshoz' }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/login'));
    expect(new URLSearchParams(router.state.location.search).get('from')).toBe('/gym?week=2026-12-28');
  });

  // Tests: stepping to the next week, while the server needs some time.
  // Expected: the old week stays with its own dates and bookings, then both change together.
  it('changes the week in one step', async () => {
    calendar([FOREIGN]);
    const { actions } = renderApp('/gym', userWith());
    expect(await screen.findByText('Zsákolás')).toBeVisible();
    let answer = () => {};
    server.use(
      http.get('/api/gym-reservations/calendar', async () => {
        await new Promise<void>((resolve) => (answer = resolve));
        return HttpResponse.json({ from: '2027-01-04', rules: RULES, slots: [] });
      }),
    );
    await actions.click(screen.getByRole('button', { name: 'Következő hét' }));
    expect(screen.getByText('Zsákolás')).toBeVisible();
    expect(screen.getByRole('button', { name: /december 28.*hétfő/ })).toBeVisible();
    await waitFor(() => {
      answer();
      expect(screen.getByRole('button', { name: /január 4.*hétfő/ })).toBeVisible();
    });
    expect(screen.queryByText('Zsákolás')).not.toBeInTheDocument();
  });

  // Tests: booking with the form.
  // Expected: only free times are offered, the server gets them in UTC, and the new booking appears.
  it('books a free slot', async () => {
    const slots = [OWN];
    calendar(slots);
    let sent: unknown;
    server.use(
      http.post('/api/gym-reservations', async ({ request }) => {
        sent = await request.json();
        slots.push({ ...OWN, ...(sent as object), reservationId: 'own-2' });
        return HttpResponse.json({}, { status: 201 });
      }),
    );
    const { actions } = renderApp('/gym', userWith());
    const start = await screen.findByLabelText('Kezdés');
    await actions.click(start);
    expect(await screen.findByRole('option', { name: '20:00' })).toBeVisible();
    expect(screen.queryByRole('option', { name: '18:00' })).not.toBeInTheDocument();
    await actions.keyboard('{Escape}');
    await choose(actions, start, '20:00');
    expect(within(screen.getByLabelText('Vége')).getAllByText('21:00')[0]).toBeVisible();
    await choose(actions, screen.getByLabelText('Vége'), '24:00');
    // Nothing can be booked without a title.
    expect(screen.getByRole('button', { name: 'Foglalás' })).toBeDisabled();
    await actions.type(screen.getByLabelText('Cím'), 'Esti edzés');
    await actions.click(screen.getByRole('button', { name: 'Foglalás' }));

    await waitFor(() => expect(screen.getAllByRole('button', { name: /^Saját foglalás/ })).toHaveLength(2));
    expect(sent).toEqual({ title: 'Esti edzés', startTime: '2026-12-31T19:00:00.000Z', endTime: '2026-12-31T23:00:00.000Z' });
    expect(screen.getByRole('button', { name: 'Foglalás' })).toBeDisabled();
  });

  // Tests: a slot that somebody else has just booked.
  // Expected: the reason from the server is shown.
  it('explains a refused booking', async () => {
    calendar([]);
    server.use(http.post('/api/gym-reservations', () => problem(409, 'Ez az időpont már foglalt.')));
    const { actions } = renderApp('/gym', userWith());
    await choose(actions, await screen.findByLabelText('Kezdés'), '10:00');
    await actions.type(screen.getByLabelText('Cím'), 'Edzés');
    await actions.click(screen.getByRole('button', { name: 'Foglalás' }));
    expect(await screen.findByText('Ez az időpont már foglalt.')).toBeInTheDocument();
  });

  // Tests: cancelling an own booking from the calendar.
  // Expected: it asks first, then the booking disappears.
  it('cancels an own booking', async () => {
    const slots = [OWN];
    calendar(slots);
    server.use(
      http.post('/api/gym-reservations/own-1/cancel', () => {
        slots.pop();
        return HttpResponse.json({});
      }),
    );
    const { actions } = renderApp('/gym', userWith());
    await actions.click(await screen.findByRole('button', { name: /^Saját foglalás/ }));
    await actions.click(await screen.findByRole('button', { name: 'Visszavonás' }));
    await actions.click(await screen.findByRole('button', { name: 'Foglalás visszavonása' }));
    await waitFor(() => expect(screen.queryByText('Kezdő edzés')).not.toBeInTheDocument());
  });

  // Tests: the same calendar for a manager, who can also move bookings.
  // Expected: the name is visible, and the booking gets the chosen time and title.
  it('lets managers move any booking', async () => {
    calendar(
      [{ ...FOREIGN, reservationId: 'r-1', user: { id: 'user-2', displayName: 'Minta Márta', email: 'm@example.com' } }],
      '2026-12-30',
    );
    let sent: unknown;
    server.use(
      http.put('/api/admin/gym-reservations/r-1', async ({ request }) => {
        sent = await request.json();
        return HttpResponse.json({});
      }),
    );
    const { actions } = renderApp('/gym', userWith('GYM_RENTER'));
    await actions.click(await screen.findByRole('button', { name: /Minta Márta/ }));
    expect(await screen.findByRole('link', { name: 'm@example.com' })).toBeVisible();
    await actions.click(screen.getByRole('button', { name: 'Módosítás' }));

    const dialog = await screen.findByRole('dialog', { name: 'Foglalás módosítása' });
    // Its own place must not block it.
    await choose(actions, await within(dialog).findByLabelText('Kezdés'), '11:00');
    await actions.type(within(dialog).getByLabelText('Cím'), ' kesztyűvel');
    await actions.click(within(dialog).getByRole('button', { name: 'Mentés' }));
    await waitFor(() => expect(dialog).not.toBeInTheDocument());
    expect(sent).toEqual({ title: 'Zsákolás kesztyűvel', startTime: '2027-01-02T10:00:00.000Z', endTime: '2027-01-02T11:00:00.000Z' });
  });

  // Tests: a week that is too far away.
  // Expected: an explanation instead of the form.
  it('explains when a week cannot be booked', async () => {
    calendar([]);
    renderApp('/gym?week=2027-02-01', userWith());
    expect(await screen.findByText(/Erre a hétre nem lehet foglalni/)).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Foglalás' })).not.toBeInTheDocument();
  });
});
