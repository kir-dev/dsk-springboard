import { screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';
import type { Faq, ManagedRenting, ManagedUser } from '@/api/types';
import { ADMIN, equipment, renting, userWith } from '@/test/data';
import { choose } from '@/test/choose';
import { renderApp } from '@/test/renderApp';
import { pageOf, problem, server } from '@/test/server';

const managed = (changes: Partial<ManagedRenting> = {}): ManagedRenting => ({
  renting: renting(),
  user: { id: 'user-2', displayName: 'Minta Márta', email: 'marta@example.com' },
  nextSteps: ['ACCEPTED', 'REJECTED'],
  ...changes,
});

const managedUser = (changes: Partial<ManagedUser> = {}): ManagedUser => ({
  id: 'user-2',
  displayName: 'Minta Márta',
  email: 'marta@example.com',
  provider: 'GOOGLE',
  roles: ['USER'],
  createdAt: '2026-11-01T10:00:00Z',
  lastLoginAt: '2026-12-29T10:00:00Z',
  ...changes,
});

describe('renting management', () => {
  // Tests: accepting a request, which needs no confirmation.
  // Expected: the server gets the new status, and the buttons of the next step appear.
  it('accepts a request', async () => {
    let item = managed();
    server.use(
      http.get('/api/admin/rentings', () => HttpResponse.json(pageOf([item]))),
      http.patch('/api/admin/rentings/renting-1/status', async ({ request }) => {
        expect(await request.json()).toEqual({ status: 'ACCEPTED' });
        item = managed({ renting: renting({ status: 'ACCEPTED' }), nextSteps: ['ISSUED', 'CANCELLED'] });
        return HttpResponse.json(item);
      }),
    );
    const { actions } = renderApp('/admin/rentings', userWith('EQUIPMENT_RENTER'));
    expect(await screen.findByText('Minta Márta')).toBeVisible();
    await actions.click(screen.getByRole('button', { name: 'Elfogadás' }));
    expect(await screen.findByRole('button', { name: 'Kiadás' })).toBeVisible();
    expect(screen.getByText('Elfogadva')).toBeVisible();
  });

  // Tests: rejecting a request, but changing one's mind first.
  // Expected: nothing is sent until the question is confirmed. If the server refuses it, the dialog stays open.
  it('confirms a rejection', async () => {
    let requests = 0;
    server.use(
      http.get('/api/admin/rentings', () => HttpResponse.json(pageOf([managed()]))),
      http.patch('/api/admin/rentings/renting-1/status', () => {
        requests++;
        return problem(409, 'A bérlés állapota már megváltozott.');
      }),
    );
    const { actions } = renderApp('/admin/rentings', userWith('EQUIPMENT_RENTER'));
    await actions.click(await screen.findByRole('button', { name: 'Elutasítás' }));
    await actions.click(await screen.findByRole('button', { name: 'Mégsem' }));
    expect(requests).toBe(0);

    await actions.click(screen.getByRole('button', { name: 'Elutasítás' }));
    const dialog = await screen.findByRole('alertdialog');
    await actions.click(within(dialog).getByRole('button', { name: 'Elutasítás' }));
    expect(await screen.findByText('A bérlés állapota már megváltozott.')).toBeInTheDocument();
    expect(dialog).toBeInTheDocument();
  });

  // Tests: the filter for closed rentings.
  // Expected: one choice asks for all three final statuses.
  it('filters by status', async () => {
    let statuses: string[] = [];
    server.use(
      http.get('/api/admin/rentings', ({ request }) => {
        statuses = new URL(request.url).searchParams.getAll('status');
        return HttpResponse.json(pageOf([]));
      }),
    );
    const { actions } = renderApp('/admin/rentings', userWith('EQUIPMENT_RENTER'));
    await choose(actions, await screen.findByLabelText('Állapot'), 'Lezárt');
    await waitFor(() => expect(statuses).toEqual(['RETURNED', 'REJECTED', 'CANCELLED']));
  });
});

describe('inventory management', () => {
  // Tests: a new equipment whose image is refused, then saved again without the image.
  // Expected: it is created only once, the second save changes the existing one.
  it('does not create the equipment twice', async () => {
    const calls: string[] = [];
    server.use(
      http.get('/api/sports', () => HttpResponse.json([{ id: 'football', name: 'Labdarúgás' }])),
      http.get('/api/equipments', () => HttpResponse.json(pageOf([]))),
      http.post('/api/equipments', () => {
        calls.push('create');
        return HttpResponse.json(equipment(), { status: 201 });
      }),
      http.put('/api/equipments/ball/image', () => {
        calls.push('image');
        return problem(400, 'A fájl nem kép.');
      }),
      http.put('/api/equipments/ball', () => {
        calls.push('update');
        return HttpResponse.json(equipment());
      }),
    );
    const { actions } = renderApp('/admin/equipment', userWith('EQUIPMENT_RENTER'));
    const create = await screen.findByRole('button', { name: 'Új sportszer' });
    await waitFor(() => expect(create).toBeEnabled());
    await actions.click(create);
    const dialog = await screen.findByRole('dialog', { name: 'Új sportszer' });
    await actions.type(within(dialog).getByLabelText('Név'), 'Focilabda');
    await choose(actions, within(dialog).getByLabelText('Sport'), 'Labdarúgás');
    await actions.upload(within(dialog).getByLabelText('Kép'), new File(['x'], 'ball.png', { type: 'image/png' }));
    const save = within(dialog).getByRole('button', { name: 'Mentés' });
    await actions.click(save);
    expect(await within(dialog).findByText('A fájl nem kép.')).toBeVisible();
    await waitFor(() => expect(save).toBeEnabled());
    await actions.click(save);
    await waitFor(() => expect(calls).toEqual(['create', 'image', 'update', 'image']));
  });
});

describe('FAQ management', () => {
  // Tests: moving the second question up.
  // Expected: the server gets all ids in the new order, and the ends of the list cannot be moved further.
  it('reorders the questions', async () => {
    let items: Faq[] = ['a', 'b', 'c'].map((id) => ({ id, question: `Kérdés ${id}`, answer: 'Válasz' }));
    server.use(
      http.get('/api/faq', () => HttpResponse.json(items)),
      http.put('/api/faq/order', async ({ request }) => {
        const { ids } = (await request.json()) as { ids: string[] };
        items = ids.map((id) => items.find((item) => item.id === id)!);
        return HttpResponse.json(items);
      }),
    );
    const { actions } = renderApp('/admin/faq', ADMIN);
    expect(await screen.findByRole('button', { name: 'Feljebb: Kérdés a' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Lejjebb: Kérdés c' })).toBeDisabled();
    await actions.click(screen.getByRole('button', { name: 'Feljebb: Kérdés b' }));
    await waitFor(() => expect(items.map(({ id }) => id)).toEqual(['b', 'a', 'c']));
    await waitFor(() => expect(screen.getByRole('button', { name: 'Feljebb: Kérdés b' })).toBeDisabled());
  });
});

describe('user management', () => {
  // Tests: giving the gym role to somebody from outside the club, then opening their roles again.
  // Expected: they become a member, too, which cannot be taken away while they have the office. The list shows both.
  it('grants a role', async () => {
    let person = managedUser();
    server.use(
      http.get('/api/admin/users', () => HttpResponse.json(pageOf([person]))),
      http.put('/api/admin/users/user-2/roles', async ({ request }) => {
        person = managedUser((await request.json()) as Partial<ManagedUser>);
        return HttpResponse.json(person);
      }),
    );
    const { actions } = renderApp('/admin/users', ADMIN);
    await actions.click(await screen.findByRole('button', { name: 'Jogok módosítása: Minta Márta' }));
    expect(await screen.findByRole('checkbox', { name: /^tag/ })).not.toBeChecked();
    await actions.click(screen.getByRole('checkbox', { name: /gym felelős/ }));
    expect(screen.getByRole('checkbox', { name: /^tag/ })).toBeChecked();
    expect(screen.getByRole('checkbox', { name: /^tag/ })).toBeDisabled();
    await actions.click(screen.getByRole('button', { name: 'Mentés' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(person.roles).toEqual(['USER', 'GYM_RENTER', 'MEMBER']);
    const row = within(await within(await screen.findByRole('main')).findByRole('listitem'));
    expect(row.getByText('gym felelős')).toBeVisible();
    expect(row.getByText('tag')).toBeVisible();
    expect(row.queryByText('felhasználó')).not.toBeInTheDocument();
  });

  // Tests: an admin opens their own roles.
  // Expected: the admin role cannot be unchecked, so there is always an admin.
  it('protects the own admin role', async () => {
    const self = managedUser({ id: ADMIN.id, displayName: ADMIN.displayName, roles: ['USER', 'MEMBER', 'ADMIN'] });
    server.use(http.get('/api/admin/users', () => HttpResponse.json(pageOf([self]))));
    const { actions } = renderApp('/admin/users', ADMIN);
    await actions.click(await screen.findByRole('button', { name: /Jogok módosítása/ }));
    expect(await screen.findByRole('checkbox', { name: /^admin/ })).toBeDisabled();
    expect(screen.getByText('A saját admin jogodat nem veheted el.')).toBeVisible();
  });
});

describe('visitor statistics', () => {
  const openWith = (dashboardUrl: string | null) => {
    server.use(http.get('/api/admin/statistics', () => HttpResponse.json({ dashboardUrl })));
    renderApp('/admin/visitors', ADMIN);
  };

  // Tests: a shared link of Plausible.
  // Expected: the statistics appear inside the page, and can be opened at Plausible, too.
  it('shows the statistics of a shared link', async () => {
    openWith('https://plausible.io/share/dsk?auth=key');
    expect(await screen.findByTitle('Látogatottsági statisztika')).toHaveAttribute(
      'src',
      'https://plausible.io/share/dsk?auth=key&embed=true&theme=light',
    );
    expect(screen.getByRole('link', { name: /Plausible/ })).toHaveAttribute('href', 'https://plausible.io/share/dsk?auth=key');
  });

  // Tests: addresses that cannot be shown inside the page.
  // Expected: a sentence tells what to do, instead of an empty frame.
  it.each([
    // The dashboard itself needs a login at Plausible
    ['https://plausible.io/dsk', 'A statisztika a Plausible oldalán nyílik meg'],
    // There is no account yet
    [null, 'A látogatók számlálása még nincs bekapcsolva'],
  ])('explains why nothing is shown: %s', async (address, text) => {
    openWith(address);
    expect(await screen.findByText(text)).toBeVisible();
    expect(screen.queryByTitle('Látogatottsági statisztika')).not.toBeInTheDocument();
  });
});
