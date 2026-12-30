import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';
import { problem, server } from '@/test/server';
import { api, ApiError, unwrap } from './client';

const save = () => unwrap(api.POST('/api/sports', { body: { name: '' } }));

describe('API client', () => {
  // Tests: a modifying request while the CSRF cookie is missing.
  // Expected: the cookie is requested first, and its decoded value is sent in the header.
  it('gets a CSRF token when there is none', async () => {
    document.cookie = 'XSRF-TOKEN=; max-age=0';
    let sent: string | null = null;
    server.use(
      http.get('/api/auth/csrf', () => {
        document.cookie = 'XSRF-TOKEN=fresh%3Dtoken';
        return new HttpResponse(null, { status: 204 });
      }),
      http.post('/api/sports', ({ request }) => {
        sent = request.headers.get('X-XSRF-TOKEN');
        return HttpResponse.json({ id: '1', name: 'Judo' }, { status: 201 });
      }),
    );
    await save();
    expect(sent).toBe('fresh=token');
  });

  // Tests: a request refused by the validation of the server.
  // Expected: an ApiError with the Hungarian message and the messages of the fields.
  it('turns problem responses into errors', async () => {
    server.use(http.post('/api/sports', () => problem(400, 'Hibás adatok.', { name: 'Kötelező.' })));
    const error = await save().catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ status: 400, message: 'Hibás adatok.', fieldErrors: { name: 'Kötelező.' } });
  });

  // Tests: an answer that is not JSON, and a server that cannot be reached.
  // Expected: a readable Hungarian message in both cases.
  it('explains errors without details', async () => {
    server.use(http.post('/api/sports', () => new HttpResponse('<html>', { status: 502 })));
    await expect(save()).rejects.toMatchObject({ status: 502, message: expect.stringContaining('Váratlan hiba') });
    server.use(http.post('/api/sports', () => HttpResponse.error()));
    await expect(save()).rejects.toMatchObject({ status: 0, message: expect.stringContaining('Nem érjük el') });
  });
});
