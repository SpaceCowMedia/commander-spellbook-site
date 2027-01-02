import { describe, expect, test } from 'vitest';
import { FetchError, ResponseError } from '@space-cow-media/spellbook-client';
import { errorBody, loadingErrorMessage } from 'lib/http/httpErrors';

const answer = (status: number, body: unknown, headers?: HeadersInit) =>
  new ResponseError(new Response(typeof body === 'string' ? body : JSON.stringify(body), { status, headers }));

describe('loadingErrorMessage', () => {
  test('says what is wrong with a rejected query', async () => {
    const rejected = answer(400, { q: ['Too many search parameters.'] });
    expect(await loadingErrorMessage(rejected)).toBe('Too many search parameters.');
  });

  test('says how long to wait when there are too many requests', async () => {
    const throttled = answer(429, { detail: 'Request was throttled.' }, { 'Retry-After': '30' });
    expect(await loadingErrorMessage(throttled)).toContain('Please wait 30 seconds and try again.');
  });

  test('goes by the status when the body explains nothing', async () => {
    expect(await loadingErrorMessage(answer(400, '<html>'))).toContain('The request was not valid.');
    expect(await loadingErrorMessage(answer(504, ''))).toContain('took too long to answer');
  });

  test('takes an API that cannot be reached for one that is down', async () => {
    const unreachable = new FetchError(new TypeError('Failed to fetch'));
    expect(await loadingErrorMessage(unreachable)).toContain('temporarily unavailable');
    expect(await loadingErrorMessage(new Error('anything else'))).toContain('Something went wrong.');
  });
});

test('errorBody can be read more than once', async () => {
  const rejected = answer(400, { main: ['Too many cards.'] });
  expect(await errorBody(rejected)).toEqual({ main: ['Too many cards.'] });
  expect(await errorBody(rejected)).toEqual({ main: ['Too many cards.'] });
});
