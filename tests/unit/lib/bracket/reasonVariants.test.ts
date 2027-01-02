import { expect, test, vi } from 'vitest';
import { RuleEnum, Variant, VariantsApi } from '@space-cow-media/spellbook-client';
import { fetchVariantsById, reasonVariantIds, variantIdQueries } from 'lib/bracket/reasonVariants';

test('reasonVariantIds lists each variant once, leaving out the given one', () => {
  const reasons = [
    { rule: RuleEnum.Lock, notAllowed: [1, 2], judgementCall: [3], cards: [], variants: ['1-2', '1-3'] },
    { rule: RuleEnum.TwoCardCombo, notAllowed: [1, 2, 3], judgementCall: [], cards: [], variants: ['1-3', '2-4'] },
  ];
  expect(reasonVariantIds(reasons, '1-2')).toEqual(['1-3', '2-4']);
});

test('variantIdQueries joins as many ids into a query as the search takes', () => {
  expect(variantIdQueries(['1-2', '1-3'])).toEqual(['sid:1-2 or sid:1-3']);
  expect(variantIdQueries([])).toEqual([]);
  const many = Array.from({ length: 24 }, (_, index) => `${1000 + index}-${2000 + index}-${3000 + index}`);
  const terms = variantIdQueries(many).map((query) => query.split(' or '));
  expect(terms.map(({ length }) => length)).toEqual([10, 10, 4]);
  expect(terms.flat()).toEqual(many.map((id) => `sid:${id}`));
});

test('fetchVariantsById makes one request and keeps the order of the ids', async () => {
  const variantsList = vi.fn().mockResolvedValue({
    results: [{ id: '1-3' }, { id: '2-4' }] as Variant[],
  });
  const api = { variantsList } as unknown as VariantsApi;
  const found = await fetchVariantsById(api, ['2-4', '9-9', '1-3']);
  expect(variantsList).toHaveBeenCalledTimes(1);
  expect(variantsList).toHaveBeenCalledWith({ q: 'sid:2-4 or sid:9-9 or sid:1-3', limit: 10, groupByCombo: false });
  expect(found.map(({ id }) => id)).toEqual(['2-4', '1-3']);
});
