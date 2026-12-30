import { screen, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { openAddress } from '@/lib/openAddress';
import { userWith } from '@/test/data';
import { choose } from '@/test/choose';
import { renderApp } from '@/test/renderApp';
import { pageOf, problem, server } from '@/test/server';
import { saveReturnPath, takeReturnPath } from './returnPath';

// The test browser cannot leave the page.
vi.mock('@/lib/openAddress');

const offerMockLogin = () =>
  server.use(
    http.get('/api/auth/options', () => HttpResponse.json({ mockLogin: true, providers: [] })),
    http.get('/api/auth/mock', () =>
      HttpResponse.json([
        { key: 'USER', provider: 'AUTHSCH', displayName: 'Teszt Elek', roles: [] },
        { key: 'GOOGLE_USER', provider: 'GOOGLE', displayName: 'Minta Márta', roles: [] },
      ]),
    ),
  );

const emptyGym = () =>
  server.use(
    http.get('/api/gym-reservations/calendar', ({ request }) =>
      HttpResponse.json({
        from: new URL(request.url).searchParams.get('from'),
        rules: {
          openTime: '08:00:00',
          closeTime: '00:00:00',
          stepMinutes: 30,
          maxDurationMinutes: 240,
          firstBookableDay: '2026-12-31',
          lastBookableDay: '2027-01-13',
        },
        slots: [],
      }),
    ),
  );

const emptyProfile = () =>
  server.use(
    http.get('/api/gym-reservations/mine', () => HttpResponse.json(pageOf([]))),
    http.get('/api/rentings/mine', () => HttpResponse.json(pageOf([]))),
    http.get('/api/logs', () => HttpResponse.json(pageOf([]))),
  );

describe('login', () => {
  beforeEach(() => vi.mocked(openAddress).mockReset());

  // Tests: a guest opens the profile with something in its address, and logs in with a test user.
  // Expected: first the login page, after it the profile with the same address.
  it('returns to the page that needed it', async () => {
    offerMockLogin();
    emptyProfile();
    let loggedIn = false;
    server.use(
      http.get('/api/users/me', () => (loggedIn ? HttpResponse.json(userWith()) : problem(401, 'Belépés kell.'))),
      http.post('/api/auth/mock', () => {
        loggedIn = true;
        return new HttpResponse(null, { status: 204 });
      }),
    );
    const { actions, router } = renderApp('/profile?a=1&b=2');

    await actions.click(await screen.findByRole('button', { name: 'Belépés AuthSCH-fiókkal' }));
    expect(router.state.location.pathname).toBe('/login');
    // Only the users of the chosen provider are offered.
    expect(screen.queryByText('Minta Márta')).not.toBeInTheDocument();
    await actions.click(await screen.findByRole('button', { name: /Teszt Elek/ }));

    expect(await screen.findByRole('heading', { name: 'Profil' })).toBeVisible();
    expect(router.state.location.search).toBe('?a=1&b=2');
  });

  // Tests: arriving on the home page from AuthSCH or Google, which cannot return anywhere else.
  // Expected: the remembered page opens, and only once.
  it('continues after a real login', async () => {
    emptyGym();
    saveReturnPath('/gym');
    const { router } = renderApp('/', userWith());
    expect(await screen.findByRole('heading', { name: 'Boxterem' })).toBeVisible();
    expect(router.state.location.pathname).toBe('/gym');
    expect(sessionStorage).toHaveLength(0);
  });

  // Tests: a login that failed at the provider, while only AuthSCH is configured.
  // Expected: a message, and no button for Google.
  it('shows a failed login and only the configured providers', async () => {
    server.use(
      http.get('/api/auth/options', () =>
        HttpResponse.json({ mockLogin: false, providers: [{ provider: 'AUTHSCH', url: '/oauth2/authorization/authsch' }] }),
      ),
    );
    renderApp('/login?error=failed');
    expect(await screen.findByRole('button', { name: 'Belépés AuthSCH-fiókkal' })).toBeVisible();
    expect(screen.getByRole('alert')).toHaveTextContent('A belépés nem sikerült');
    expect(screen.queryByRole('button', { name: /Google/ })).not.toBeInTheDocument();
  });

  // Tests: the session ends while a protected page is open.
  // Expected: the next refused request leads to the login page.
  it('asks for a login when the session has ended', async () => {
    offerMockLogin();
    server.use(http.get('/api/admin/users', () => HttpResponse.json(pageOf([]))));
    const { actions, router } = renderApp('/admin/users', userWith('ADMIN'));
    const role = await screen.findByLabelText('Jogkör');
    server.use(http.get('/api/admin/users', () => problem(401, 'Bejelentkezés szükséges.')));
    await choose(actions, role, 'hír felelős');
    await waitFor(() => expect(router.state.location.pathname).toBe('/login'));
  });

  // Tests: login links with an address of another site, written in the usual tricky ways.
  // Expected: after the login the home page opens instead of them.
  it.each([
    // A whole address
    'https://example.com',
    // The browser would add the protocol
    '//example.com',
    // Browsers read a backslash as a slash
    '/\\example.com',
  ])('does not leave the site for %s', async (from) => {
    const { router } = renderApp(`/login?from=${encodeURIComponent(from)}`, userWith());
    expect(await screen.findByRole('heading', { name: 'Hírek' })).toBeVisible();
    expect(router.state.location.pathname).toBe('/');
  });

  // Tests: the button of a real provider, pressed by a guest who wanted to open the profile.
  // Expected: the browser goes to the address of the provider, and the page is remembered.
  it('goes to the provider', async () => {
    server.use(
      http.get('/api/auth/options', () =>
        HttpResponse.json({ mockLogin: false, providers: [{ provider: 'AUTHSCH', url: '/oauth2/authorization/authsch' }] }),
      ),
    );
    const { actions } = renderApp('/profile');
    await actions.click(await screen.findByRole('button', { name: 'Belépés AuthSCH-fiókkal' }));
    expect(openAddress).toHaveBeenCalledWith('/oauth2/authorization/authsch');
    expect(takeReturnPath()).toBe('/profile');
  });

  // Tests: logging out from the profile, first while the server is failing.
  // Expected: the error is shown and nothing happens, then the home page is loaded as a new visit.
  it('logs out', async () => {
    server.use(
      http.get('/api/gym-reservations/mine', () => HttpResponse.json(pageOf([]))),
      http.get('/api/rentings/mine', () => HttpResponse.json(pageOf([]))),
      http.get('/api/logs', () => HttpResponse.json(pageOf([]))),
      http.post('/api/auth/logout', () => problem(500, 'Váratlan hiba történt.')),
    );
    const { actions } = renderApp('/profile', userWith());
    const button = await screen.findByRole('button', { name: 'Kilépés' });
    await actions.click(button);
    expect(await screen.findByText('Váratlan hiba történt.')).toBeInTheDocument();
    expect(openAddress).not.toHaveBeenCalled();

    server.use(http.post('/api/auth/logout', () => new HttpResponse(null, { status: 204 })));
    await actions.click(button);
    await waitFor(() => expect(openAddress).toHaveBeenCalledWith('/'));
  });

  // Tests: the user disappears while the profile is open, for example because of an expired session.
  // Expected: the login page opens, and the profile does not crash without a user.
  it('leaves the profile without a crash when the session ends', async () => {
    server.use(
      http.get('/api/gym-reservations/mine', () => problem(401, 'Bejelentkezés szükséges.')),
      http.get('/api/rentings/mine', () => HttpResponse.json(pageOf([]))),
      http.get('/api/logs', () => HttpResponse.json(pageOf([]))),
    );
    const { router } = renderApp('/profile', userWith());
    await waitFor(() => expect(router.state.location.pathname).toBe('/login'));
    expect(screen.queryByText('Hiba történt')).not.toBeInTheDocument();
  });
});
