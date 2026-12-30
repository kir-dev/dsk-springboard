import { screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Article } from '@/api/types';
import { userWith } from '@/test/data';
import { renderApp } from '@/test/renderApp';
import { pageOf, problem, server } from '@/test/server';

const article = (changes: Partial<Article> = {}): Article => ({
  id: 'a-1',
  title: 'Új sátrak',
  content: 'Öt új sátor érkezett.',
  authorName: 'Hírvivő Hanna',
  createdAt: '2026-12-29T23:30:00Z',
  ...changes,
});

describe('news', () => {
  afterEach(() => vi.restoreAllMocks());

  // Tests: the feed on the home page with a short article, and one that has more text than what fits in three lines.
  // Expected: only the long one can be opened. It opens and closes in place, and no article has a page of its own.
  it('opens a long article in the feed', async () => {
    // There is no layout in jsdom, so the test says which text is too tall.
    vi.spyOn(Element.prototype, 'scrollHeight', 'get').mockImplementation(function (this: Element) {
      return this.textContent.length > 300 ? 500 : 0;
    });
    const long = article({ id: 'a-2', title: 'Bajnokság', content: 'Szabályok. '.repeat(100) });
    server.use(http.get('/api/news', () => HttpResponse.json(pageOf([article(), long]))));
    const { actions } = renderApp('/');
    const card = await screen.findByRole('article', { name: 'Bajnokság' });
    expect(within(screen.getByRole('article', { name: 'Új sátrak' })).queryByRole('button')).not.toBeInTheDocument();
    expect(within(screen.getByRole('main')).queryByRole('link')).not.toBeInTheDocument();

    await actions.click(within(card).getByRole('button', { name: 'Tovább' }));
    expect(within(card).getByRole('button', { name: 'Kevesebb' })).toHaveAttribute('aria-expanded', 'true');
    await actions.click(within(card).getByRole('button', { name: 'Kevesebb' }));
    expect(within(card).getByRole('button', { name: 'Tovább' })).toHaveAttribute('aria-expanded', 'false');
  });

  // Tests: an article that was never changed, and one that was changed on the next day.
  // Expected: both show the author and the time of publishing in Budapest, only the second one the time of the change.
  it('shows who wrote an article and when', async () => {
    const edited = article({ id: 'a-2', title: 'Bajnokság', editedAt: '2026-12-30T08:05:00Z' });
    server.use(http.get('/api/news', () => HttpResponse.json(pageOf([article(), edited]))));
    renderApp('/');
    const first = await screen.findByRole('article', { name: 'Új sátrak' });
    expect(within(first).getByText('Hírvivő Hanna')).toBeVisible();
    expect(within(first).getByText('2026. dec. 30. 00:30')).toBeVisible();
    expect(within(first).queryByText(/Szerkesztve/)).not.toBeInTheDocument();

    const second = screen.getByRole('article', { name: 'Bajnokság' });
    expect(within(second).getByText('2026. dec. 30. 00:30')).toBeVisible();
    expect(within(second).getByText(/Szerkesztve/)).toHaveTextContent('Szerkesztve: 2026. dec. 30. 09:05');
  });

  // Tests: a blogger writes an article, but the server refuses the title at first.
  // Expected: the error stands at the field, the text is not lost, and the second try succeeds.
  it('creates an article', async () => {
    const articles: Article[] = [];
    let attempts = 0;
    server.use(
      http.get('/api/news', () => HttpResponse.json(pageOf(articles))),
      http.post('/api/news', async ({ request }) => {
        if (attempts++ === 0) return problem(400, 'Hibás adatok.', { title: 'Ez a cím túl hosszú.' });
        articles.push(article((await request.json()) as object));
        return HttpResponse.json(articles[0], { status: 201 });
      }),
    );
    const { actions } = renderApp('/admin/news', userWith('BLOGGER'));
    await actions.click(await screen.findByRole('button', { name: 'Új hír' }));
    const dialog = await screen.findByRole('dialog', { name: 'Új hír' });
    await actions.type(within(dialog).getByLabelText('Cím'), 'Edzés');
    await actions.type(within(dialog).getByLabelText('Szöveg'), 'Holnap hatkor.');
    await actions.click(within(dialog).getByRole('button', { name: 'Mentés' }));

    expect(await within(dialog).findByText('Ez a cím túl hosszú.')).toBeVisible();
    expect(within(dialog).getByLabelText('Cím')).toBeInvalid();
    expect(within(dialog).getByLabelText('Szöveg')).toHaveValue('Holnap hatkor.');
    await actions.click(within(dialog).getByRole('button', { name: 'Mentés' }));
    await waitFor(() => expect(dialog).not.toBeInTheDocument());
    expect(await screen.findByText('Edzés')).toBeVisible();
  });
});
