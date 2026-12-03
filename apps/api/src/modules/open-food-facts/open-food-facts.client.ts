import { setTimeout as delay } from 'node:timers/promises';

import type { FoodInput, OffProduct } from '@gym/shared';
import { Inject, Injectable, Logger } from '@nestjs/common';
import type { z } from 'zod';

import { ServiceUnavailableError } from '../../common/errors/domain-errors.js';
import { AppConfig } from '../../config/app-config.js';

import { CircuitBreaker } from './circuit-breaker.js';
import {
  offProductResponseSchema,
  offSearchResponseSchema,
  toFoodInput,
  toOffProducts,
} from './off-response.js';
import { RequestBudget } from './request-budget.js';

export const OFF_FETCH = Symbol('OFF_FETCH');

// Constants, never built from user input: the only variable parts are an encoded query and a barcode.
const SEARCH_URL = 'https://search.openfoodfacts.org/search';
const PRODUCT_URL = 'https://world.openfoodfacts.org/api/v2/product';
const LANGUAGES = 'en,fr,de';
const RESULTS = '20';

/** Their limits are 10 searches and 15 products per minute and IP; we stay just below. */
const SEARCHES_PER_MINUTE = 9;
const PRODUCTS_PER_MINUTE = 14;

const ATTEMPT_TIMEOUT_MS = 4000;
const TOTAL_TIMEOUT_MS = 8000;
const RETRY_DELAYS_MS = [300, 900];
const MAX_RESPONSE_BYTES = 1024 * 1024;
const BREAKER_FAILURES = 4;
const BREAKER_COOLDOWN_MS = 60_000;

const UNAVAILABLE =
  'Open Food Facts does not answer right now. Try later, or create the food yourself.';
const BUSY = 'Too many requests to Open Food Facts. Try again in a minute.';

const NOT_FOUND = 404;
const TOO_MANY_REQUESTS = 429;

@Injectable()
export class OpenFoodFactsClient {
  private readonly logger = new Logger(OpenFoodFactsClient.name);
  private readonly searchBudget = new RequestBudget(SEARCHES_PER_MINUTE);
  private readonly productBudget = new RequestBudget(PRODUCTS_PER_MINUTE);
  private readonly breaker = new CircuitBreaker(BREAKER_FAILURES, BREAKER_COOLDOWN_MS);
  private readonly userAgent: string;

  constructor(
    config: AppConfig,
    @Inject(OFF_FETCH) private readonly fetchImpl: typeof fetch,
  ) {
    this.userAgent = config.get('OFF_USER_AGENT');
  }

  async search(text: string): Promise<OffProduct[]> {
    const query = toPlainWords(text);
    if (query === '') return [];
    const params = new URLSearchParams({
      q: query,
      langs: LANGUAGES,
      page_size: RESULTS,
      fields: 'code,product_name,brands',
    });
    const response = await this.get(
      `${SEARCH_URL}?${params.toString()}`,
      offSearchResponseSchema,
      this.searchBudget,
    );
    return response ? toOffProducts(response) : [];
  }

  /** Null when the product does not exist or has no usable nutrition values. */
  async fetchFood(code: string): Promise<FoodInput | null> {
    const response = await this.get(
      `${PRODUCT_URL}/${encodeURIComponent(code)}?fields=product_name,brands,nutriments`,
      offProductResponseSchema,
      this.productBudget,
    );
    return response && toFoodInput(response);
  }

  /** Null on 404. */
  private async get<TSchema extends z.ZodType>(
    url: string,
    schema: TSchema,
    budget: RequestBudget,
  ): Promise<z.output<TSchema> | null> {
    if (this.breaker.isOpen()) throw new ServiceUnavailableError(UNAVAILABLE);
    const deadline = AbortSignal.timeout(TOTAL_TIMEOUT_MS);

    for (const retryDelay of [...RETRY_DELAYS_MS, null]) {
      if (!budget.tryTake()) throw new ServiceUnavailableError(BUSY);
      try {
        const body = await this.attempt(url, deadline);
        const result = body === null ? null : schema.parse(body);
        this.breaker.recordSuccess();
        return result;
      } catch (error) {
        this.logger.warn({ err: error }, 'Open Food Facts request failed');
        const canRetry = error instanceof RetryableError && retryDelay !== null;
        if (!canRetry || deadline.aborted) break;
        await delay(retryDelay);
      }
    }
    this.breaker.recordFailure();
    throw new ServiceUnavailableError(UNAVAILABLE);
  }

  private async attempt(url: string, deadline: AbortSignal): Promise<unknown> {
    let response: Response;
    let text: string;
    try {
      response = await this.fetchImpl(url, {
        headers: { accept: 'application/json', 'user-agent': this.userAgent },
        // A redirect could lead anywhere, including into our own network.
        redirect: 'error',
        signal: AbortSignal.any([deadline, AbortSignal.timeout(ATTEMPT_TIMEOUT_MS)]),
      });
      text = await readLimited(response);
    } catch (error) {
      if (error instanceof ResponseTooLargeError) throw error;
      throw new RetryableError('Network error or timeout', { cause: error });
    }
    if (response.status === NOT_FOUND) return null;
    if (response.status === TOO_MANY_REQUESTS) {
      // Insisting is what gets a server banned.
      this.breaker.trip();
      throw new Error('Rate limited');
    }
    if (response.status >= 500) throw new RetryableError(`Status ${response.status}`);
    if (!response.ok) throw new Error(`Status ${response.status}`);
    return JSON.parse(text) as unknown;
  }
}

class RetryableError extends Error {}
class ResponseTooLargeError extends Error {}

async function readLimited(response: Response): Promise<string> {
  const chunks: Uint8Array[] = [];
  let size = 0;
  for await (const chunk of response.body ?? []) {
    const bytes = chunk as Uint8Array;
    size += bytes.byteLength;
    if (size > MAX_RESPONSE_BYTES) throw new ResponseTooLargeError('Response too large');
    chunks.push(bytes);
  }
  return Buffer.concat(chunks).toString('utf8');
}

/** The search service understands a query language; users should only be able to send words. */
function toPlainWords(text: string): string {
  return text
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ')
    .trim()
    .toLowerCase();
}
