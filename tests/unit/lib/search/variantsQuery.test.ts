import { expect, test } from 'vitest';
import { variantsPath, variantsQuery } from 'lib/search/variantsQuery';

test('quotes the id, which would be a number of variants otherwise when it is that of a single card', () => {
  expect(variantsQuery('1234')).toBe('variant:"1234"');
});

test('searches for the variants one by one', () => {
  const url = new URL(variantsPath('1-2'), 'http://localhost');
  expect(url.pathname).toBe('/search/');
  expect(Object.fromEntries(url.searchParams)).toEqual({ q: 'variant:"1-2"', groupByCombo: 'false' });
});
