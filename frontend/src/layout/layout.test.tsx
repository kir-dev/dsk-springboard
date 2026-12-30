import { screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';
import { renderApp } from '@/test/renderApp';
import { pageOf, server } from '@/test/server';

describe('layout', () => {
  // Tests: moving the mouse over the equipment menu, clicking on its button, and moving away.
  // Expected: it opens without a click, the click does not close it, and it closes when the mouse leaves.
  it('opens the equipment menu under the mouse', async () => {
    const { actions } = renderApp('/');
    const button = await screen.findByRole('button', { name: 'Sportszerek' });
    expect(screen.queryByRole('link', { name: 'Összes sportszer' })).not.toBeInTheDocument();
    await actions.hover(button);
    expect(screen.getByRole('link', { name: 'Összes sportszer' })).toBeVisible();
    await actions.click(button);
    expect(screen.getByRole('link', { name: 'Bérlés' })).toBeVisible();
    await actions.unhover(button);
    expect(screen.queryByRole('link', { name: 'Összes sportszer' })).not.toBeInTheDocument();
  });

  // Tests: the same menu from the keyboard.
  // Expected: Enter opens it, Escape closes it and gives the focus back to the button.
  it('opens the equipment menu from the keyboard', async () => {
    const { actions } = renderApp('/');
    const button = await screen.findByRole('button', { name: 'Sportszerek' });
    button.focus();
    await actions.keyboard('{Enter}{Tab}');
    expect(screen.getByRole('link', { name: 'Összes sportszer' })).toHaveFocus();
    await actions.keyboard('{Escape}');
    expect(screen.queryByRole('link', { name: 'Összes sportszer' })).not.toBeInTheDocument();
    expect(button).toHaveFocus();
  });

  // Tests: opening another page while the server needs some time.
  // Expected: the old page stays as it was, there is no loading sign, then the new page appears with its content.
  it('replaces a page only with a finished one', async () => {
    let answer = () => {};
    server.use(
      http.get('/api/faq', async () => {
        await new Promise<void>((resolve) => (answer = resolve));
        return HttpResponse.json([{ id: 'f-1', question: 'Ki bérelhet?', answer: 'Bárki.' }]);
      }),
      http.get('/api/news', () => HttpResponse.json(pageOf([]))),
    );
    const { actions, router } = renderApp('/');
    await screen.findByRole('heading', { name: 'Hírek' });
    await actions.click(screen.getByRole('link', { name: 'Gy.I.K.' }));
    expect(router.state.navigation.state).toBe('loading');
    expect(screen.getByRole('heading', { name: 'Hírek' })).toBeVisible();
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    await waitFor(() => {
      answer();
      expect(screen.getByRole('heading', { name: 'Gyakran ismételt kérdések' })).toBeVisible();
    });
    // The answer is there at once, nothing has to be opened.
    expect(screen.getByRole('heading', { name: 'Ki bérelhet?' })).toBeVisible();
    expect(screen.getByText('Bárki.')).toBeVisible();
  });

  // Tests: the bottom of the page.
  // Expected: the contacts of the club and of the developers, in separate lists.
  it('shows how to reach the club and Kir-Dev', async () => {
    renderApp('/');
    const club = within(await screen.findByRole('list', { name: 'A Diák Sport Kör elérhetőségei' }));
    expect(club.getAllByRole('link')).toHaveLength(3);
    expect(club.getByRole('link', { name: /E-mail/ })).toHaveAttribute('href', expect.stringMatching(/^mailto:/));

    const kirDev = within(screen.getByRole('list', { name: 'A Kir-Dev elérhetőségei' }));
    expect(kirDev.getByRole('link', { name: /GitHub/ })).toHaveAttribute('href', 'https://github.com/kir-dev');
    expect(kirDev.getByRole('link', { name: /Facebook/ })).toHaveAttribute('href', 'https://facebook.com/kirdevteam');
    expect(kirDev.getAllByRole('link')).toHaveLength(2);
    expect(screen.getByRole('link', { name: /Made with/ })).toHaveAttribute('href', 'https://kir-dev.sch.bme.hu/');
  });
});
