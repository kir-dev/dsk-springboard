import { screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { beforeEach, describe, expect, it } from 'vitest';
import type { EventLog } from '@/api/types';
import { userWith } from '@/test/data';
import { renderApp } from '@/test/renderApp';
import { pageOf, server } from '@/test/server';

const LOG: EventLog = {
  id: 'log-1',
  createdAt: '2026-12-30T09:15:00Z',
  category: 'RENTING',
  message: 'Bérlés kérve -> elfogadva',
  actorName: 'Leltár Lili',
  actorRole: 'EQUIPMENT_RENTER',
  affectedUserName: 'Teszt Elek',
};

let lastQuery: URLSearchParams;

const logSection = () => screen.findByRole('region', { name: 'Eseménynapló' });

describe('event log on the profile', () => {
  beforeEach(() => {
    server.use(
      http.get('/api/gym-reservations/mine', () => HttpResponse.json(pageOf([]))),
      http.get('/api/rentings/mine', () => HttpResponse.json(pageOf([]))),
      http.get('/api/logs', ({ request }) => {
        lastQuery = new URL(request.url).searchParams;
        return HttpResponse.json(pageOf([LOG], { totalPages: 2, totalElements: 21 }));
      }),
    );
  });

  // Tests: an event of a member that a manager caused.
  // Expected: time, type, who did it with which role, and whom it affected. A member can only filter by day.
  it('shows who did what', async () => {
    renderApp('/profile', userWith());
    const section = await logSection();
    expect(await within(section).findByText('Bérlés kérve → elfogadva')).toBeVisible();
    expect(within(section).getByText('Leltár Lili (sporteszköz felelős), érintett: Teszt Elek')).toBeVisible();
    expect(within(section).getByText('2026. dec. 30. 10:15')).toBeVisible();
    expect(within(section).getByLabelText('Ettől a naptól')).toBeVisible();
    expect(within(section).queryByRole('searchbox')).not.toBeInTheDocument();
    expect(within(section).queryByRole('checkbox')).not.toBeInTheDocument();
  });

  // Tests: a manager filters by person and by two types from the second page, then removes the filters.
  // Expected: the server gets every filter, starting from the first page again.
  it('lets managers filter by person and type', async () => {
    const { actions } = renderApp('/profile', userWith('EQUIPMENT_RENTER'));
    const section = await logSection();
    await actions.click(await within(section).findByRole('button', { name: 'Következő' }));
    await waitFor(() => expect(lastQuery.get('page')).toBe('1'));

    await actions.type(within(section).getByRole('searchbox', { name: 'Név vagy e-mail-cím' }), 'elek{Enter}');
    await actions.click(within(section).getByRole('checkbox', { name: 'Bérlés' }));
    await actions.click(within(section).getByRole('checkbox', { name: 'Leltár' }));
    await waitFor(() => expect(lastQuery.getAll('category')).toEqual(['RENTING', 'EQUIPMENT']));
    expect(lastQuery.get('q')).toBe('elek');
    expect(lastQuery.get('page')).toBe('0');

    await actions.click(within(section).getByRole('button', { name: 'Szűrők törlése' }));
    await waitFor(() => expect(within(section).getByRole('searchbox')).toHaveValue(''));
    expect(within(section).getByRole('checkbox', { name: 'Bérlés' })).not.toBeChecked();
  });
});
