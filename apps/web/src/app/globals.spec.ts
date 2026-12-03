import { readFileSync } from 'node:fs';

import { expect, it } from 'vitest';

const css = readFileSync(new URL('./globals.css', import.meta.url), 'utf8');

function colourTokens(blockStart: string): string[] {
  const start = css.indexOf(`\n${blockStart} {`);
  expect(start).toBeGreaterThan(-1);
  const block = css.slice(start, css.indexOf('\n}', start));
  return [...block.matchAll(/^ {2}(--[\w-]+):/gm)]
    .map(([, name]) => name ?? '')
    .filter((name) => name !== '--radius')
    .sort();
}

it.each(['@utility tile-*', '@utility tile-night'])('%s defines every colour token', (tile) => {
  expect(colourTokens(tile)).toEqual(colourTokens(':root'));
});
