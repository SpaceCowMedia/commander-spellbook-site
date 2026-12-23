import { expect, test } from 'vitest';
import rewriteLegacyBracketTags from 'lib/search/legacyBracketTags';

test.each([
  ['bracket:ruthless', 'bracket:4'],
  ['b:exhibition', 'b:1'],
  ['brackets="Spicy"', 'brackets=3'],
  ['-bracket:core card:"Sol Ring"', '-bracket:2 card:"Sol Ring"'],
  ['(b:P OR b:o)', '(b:3 OR b:2)'],
])('%s becomes %s', (query, rewritten) => {
  expect(rewriteLegacyBracketTags(query)).toBe(rewritten);
});

test.each(['bracket<=3', 'bracket:B', 'bracket:banned', 'card:"b:core"x', 'cardb:core'])(
  '%s is left alone',
  (query) => {
    expect(rewriteLegacyBracketTags(query)).toBe(query);
  },
);
