import { screen, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';
import type { User } from '@/api/types';
import { ADMIN, userWith } from '@/test/data';
import { renderApp } from '@/test/renderApp';
import { pageOf, server } from '@/test/server';

const emptyLists = () =>
  server.use(
    http.get('/api/admin/rentings', () => HttpResponse.json(pageOf([]))),
    http.get('/api/admin/gym-reservations', () => HttpResponse.json(pageOf([]))),
  );

describe('management area', () => {
  // Tests: which pages are offered to the different roles, and which one opens first.
  // Expected: everybody sees exactly the areas of their own role.
  it.each<[string, User, string, string[]]>([
    // Manages the stock, must not see the gym
    ['equipment manager', userWith('EQUIPMENT_RENTER'), '/admin/rentings', ['Bérlések', 'Leltár']],
    // Manages the gym, must not see the rentings
    ['gym manager', userWith('GYM_RENTER'), '/admin/gym', ['Boxterem']],
    // Writes news
    ['blogger', userWith('BLOGGER'), '/admin/news', ['Hírek']],
    // Sees everything
    ['admin', ADMIN, '/admin/rentings', ['Bérlések', 'Leltár', 'Boxterem', 'Hírek', 'Gy.I.K.', 'Felhasználók', 'Látogatottság']],
  ])('shows the right pages: %s', async (_name, user, firstPage, labels) => {
    emptyLists();
    const { router } = renderApp('/admin', user);
    const menu = await screen.findByRole('navigation', { name: 'Kezelőfelület' });
    expect([...menu.querySelectorAll('a')].map((link) => link.textContent)).toEqual(labels);
    await waitFor(() => expect(router.state.location.pathname).toBe(firstPage));
  });

  // Tests: opening a management page by its address without the needed role.
  // Expected: a refusal, without asking the server for the data.
  it.each<[string, User, string]>([
    // No role at all
    ['user', userWith(), '/admin'],
    // Only a title
    ['member', userWith('MEMBER'), '/admin'],
    // The role of another area
    ['equipment manager on the gym page', userWith('EQUIPMENT_RENTER'), '/admin/gym'],
  ])('refuses %s', async (_name, user, path) => {
    renderApp(path, user);
    expect(await screen.findByText('Ehhez nincs jogosultságod')).toBeVisible();
  });

  // Tests: the header of a user, of a member and of a manager.
  // Expected: only the manager gets a link to the management area.
  it.each<[string, User, boolean]>([
    // Without a role
    ['user', userWith(), false],
    // Only a title
    ['member', userWith('MEMBER'), false],
    // With a role
    ['blogger', userWith('BLOGGER'), true],
  ])('links the area in the header: %s', async (_name, user, visible) => {
    renderApp('/', user);
    await screen.findByRole('link', { name: 'Profil' });
    expect(screen.queryAllByRole('link', { name: 'Kezelés' })).toHaveLength(visible ? 1 : 0);
  });
});
