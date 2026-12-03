import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ServiceUnavailableError } from '../../common/errors/domain-errors.js';
import { AppConfig } from '../../config/app-config.js';
import { parseEnv } from '../../config/env.schema.js';

import { OpenFoodFactsClient } from './open-food-facts.client.js';

const config = new AppConfig(
  parseEnv({
    DATABASE_URL: 'postgresql://u:p@localhost/db',
    CORS_ORIGINS: 'http://localhost:3000',
    JWT_ACCESS_SECRET: 'x'.repeat(32),
  }),
);
const json =
  (body: unknown, status = 200) =>
  () =>
    Promise.resolve(new Response(JSON.stringify(body), { status }));
const emptySearch = json({ hits: [] });
const nutella = json({
  product: { product_name: 'Nutella', nutriments: { 'energy-kcal_100g': 539 } },
});

describe('OpenFoodFactsClient', () => {
  const fetchMock = vi.fn<typeof fetch>();
  let client: OpenFoodFactsClient;

  beforeEach(() => {
    fetchMock.mockReset();
    client = new OpenFoodFactsClient(config, fetchMock);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  const sentUrl = (call = 0) => new URL(fetchMock.mock.calls[call]?.[0] as string);
  /** Runs with fake time, so that retries do not slow the tests down. */
  const settle = async <T>(promise: Promise<T>) => {
    const result = promise.then(
      (value) => ({ value }),
      (error: unknown) => ({ error }),
    );
    await vi.advanceTimersByTimeAsync(5000);
    return result;
  };

  it('identifies itself, never follows redirects and only talks to fixed hosts', async () => {
    fetchMock.mockImplementationOnce(emptySearch).mockImplementationOnce(nutella);
    await client.search('riz');
    await expect(client.fetchFood('3017620422003')).resolves.toMatchObject({ name: 'Nutella' });

    expect(sentUrl().origin + sentUrl().pathname).toBe('https://search.openfoodfacts.org/search');
    expect(sentUrl(1).origin + sentUrl(1).pathname).toBe(
      'https://world.openfoodfacts.org/api/v2/product/3017620422003',
    );
    const init = fetchMock.mock.calls[0]?.[1];
    expect(new Headers(init?.headers).get('user-agent')).toBe('PrivateFoodDiary/1.0');
    expect(init?.redirect).toBe('error');
  });

  it('sends plain words only, not the query language of the search service', async () => {
    fetchMock.mockImplementation(emptySearch);
    await client.search('Crème  brûlée:* OR (brands:"x")^2');
    expect(sentUrl().searchParams.get('q')).toBe('crème brûlée or brands x 2');
    await expect(client.search('***')).resolves.toEqual([]);
    expect(fetchMock).toHaveBeenCalledOnce();
  });

  it('returns null for an unknown product', async () => {
    fetchMock.mockImplementation(json({ status: 0 }, 404));
    await expect(client.fetchFood('1234')).resolves.toBeNull();
    expect(fetchMock).toHaveBeenCalledOnce();
  });

  it('retries failures that may pass', async () => {
    vi.useFakeTimers();
    fetchMock
      .mockRejectedValueOnce(new TypeError('network'))
      .mockImplementationOnce(json({}, 503))
      .mockImplementationOnce(nutella);
    expect(await settle(client.fetchFood('1234'))).toMatchObject({ value: { name: 'Nutella' } });
  });

  it.each([
    ['a client error', json({}, 400)],
    ['an answer that is not JSON', () => Promise.resolve(new Response('<html>'))],
    ['an answer of the wrong shape', json({ products: [] })],
    ['an endless answer', () => Promise.resolve(new Response('x'.repeat(1024 * 1024 + 1)))],
  ])('gives up at once on %s', async (_name, answer) => {
    fetchMock.mockImplementation(answer);
    await expect(client.search('riz')).rejects.toThrow(ServiceUnavailableError);
    expect(fetchMock).toHaveBeenCalledOnce();
  });

  it('stops asking a service that keeps failing, and tries again after a minute', async () => {
    vi.useFakeTimers();
    fetchMock.mockImplementation(json({}, 400));
    for (let i = 0; i < 4; i += 1) await settle(client.fetchFood('1234'));
    expect(fetchMock).toHaveBeenCalledTimes(4);

    expect(await settle(client.fetchFood('1234'))).toMatchObject({
      error: expect.any(ServiceUnavailableError) as unknown,
    });
    expect(fetchMock).toHaveBeenCalledTimes(4);

    await vi.advanceTimersByTimeAsync(60_000);
    fetchMock.mockImplementation(nutella);
    expect(await settle(client.fetchFood('1234'))).toMatchObject({ value: { name: 'Nutella' } });
  });

  it('does not insist after being told to slow down', async () => {
    fetchMock.mockImplementation(json({}, 429));
    await expect(client.search('riz')).rejects.toThrow(ServiceUnavailableError);
    await expect(client.search('riz')).rejects.toThrow(ServiceUnavailableError);
    expect(fetchMock).toHaveBeenCalledOnce();
  });

  it('stays below their limit of 10 searches a minute, for the whole server', async () => {
    vi.useFakeTimers();
    fetchMock.mockImplementation(emptySearch);
    for (let i = 0; i < 9; i += 1) await client.search(`food ${i}`);
    await expect(client.search('one more')).rejects.toThrow(/Too many requests/);
    expect(fetchMock).toHaveBeenCalledTimes(9);

    await vi.advanceTimersByTimeAsync(60_000);
    await expect(client.search('one more')).resolves.toEqual([]);
  });
});
