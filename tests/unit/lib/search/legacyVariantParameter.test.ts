import { expect, test } from 'vitest';
import rewriteLegacyVariantParameter from 'lib/search/legacyVariantParameter';

test.each([
  ['', '1-2', 'variant:"1-2"'],
  ['ci:wu OR pop>10', '1-2', 'variant:"1-2" (ci:wu OR pop>10)'],
  ['ci:wu', undefined, 'ci:wu'],
  ['ci:wu', '', 'ci:wu'],
])('%j with the variant %j becomes %s', (query, variantId, rewritten) => {
  expect(rewriteLegacyVariantParameter(query, variantId)).toBe(rewritten);
});
