import { describe, expect, it } from 'vitest';

import { pageArgs, toPage } from './page.js';

const rows = [{ id: 'a' }, { id: 'b' }, { id: 'c' }];

describe('pagination', () => {
  it('fetches one extra row and starts after the cursor', () => {
    expect(pageArgs({ limit: 2 })).toEqual({ take: 3 });
    expect(pageArgs({ limit: 2, cursor: 'a' })).toEqual({ take: 3, cursor: { id: 'a' }, skip: 1 });
  });

  it('points to the next page only when there is one', () => {
    expect(toPage(rows, 2)).toEqual({ items: [{ id: 'a' }, { id: 'b' }], nextCursor: 'b' });
    expect(toPage(rows, 3)).toEqual({ items: rows, nextCursor: null });
    expect(toPage([], 3)).toEqual({ items: [], nextCursor: null });
  });
});
