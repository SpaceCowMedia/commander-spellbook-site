import { describe, expect, test, vi } from 'vitest';
import { ResponseError, Variant, VariantsApi, VariantStatusEnum } from '@space-cow-media/spellbook-client';
import { cardSwap, findExplainedVariant, nearTwinQuery, pickExplainedVariant } from 'lib/combo/explainedVariant';

interface Piece {
  id: number;
  name: string;
}

interface Fake {
  id: string;
  cards: Piece[];
  templates?: Piece[];
  includes?: number[];
  status?: VariantStatusEnum;
  description?: string | null;
}

function variant({ id, cards, templates = [], includes = [], status = VariantStatusEnum.Ok, description }: Fake) {
  return {
    id,
    status,
    description: description === undefined ? 'Step one.' : description,
    uses: cards.map((card) => ({ card: { ...card, oracleId: `oracle-${card.id}` }, quantity: 1 })),
    requires: templates.map((template) => ({ template, quantity: 1 })),
    includes: includes.map((comboId) => ({ id: comboId })),
  } as unknown as Variant;
}

const BREATH = { id: 3259, name: 'Breath of Fury' };
const COURAGE = { id: 6486, name: 'Enduring Courage' };
const RAZORKIN = { id: 7279, name: 'Razorkin Hordecaller' };
const PURPHOROS = { id: 3480, name: 'Purphoros, Bronze-Blooded' };

const example = variant({
  id: '3259-6486-7279',
  cards: [BREATH, COURAGE, RAZORKIN],
  includes: [28576, 26406, 27045],
  status: VariantStatusEnum.E,
  description: null,
});

describe('nearTwinQuery', () => {
  test('asks for the explained variants sharing all the cards but one', () => {
    expect(nearTwinQuery(example)).toBe(
      '-is:example ((oracleid:oracle-6486 oracleid:oracle-7279) OR (oracleid:oracle-3259 oracleid:oracle-7279) OR (oracleid:oracle-3259 oracleid:oracle-6486))',
    );
  });

  test('has no near twins to ask for with a single card', () => {
    expect(nearTwinQuery(variant({ id: '3259', cards: [BREATH] }))).toBeUndefined();
  });
});

describe('pickExplainedVariant', () => {
  test('prefers the variant that includes the same combos', () => {
    const popular = variant({ id: 'popular', cards: [BREATH, PURPHOROS], includes: [28576] });
    const twin = variant({ id: 'twin', cards: [BREATH, PURPHOROS, RAZORKIN], includes: [26406, 27045, 28576] });
    expect(pickExplainedVariant(example, [popular, twin])?.id).toBe('twin');
  });

  test('falls back to the first explained variant', () => {
    const first = variant({ id: 'first', cards: [BREATH], includes: [1] });
    const second = variant({ id: 'second', cards: [BREATH], includes: [2] });
    expect(pickExplainedVariant(example, [first, second])?.id).toBe('first');
  });

  test('skips examples, drafts and variants without steps', () => {
    const otherExample = variant({ id: 'example', cards: [BREATH], status: VariantStatusEnum.E });
    const draft = variant({ id: 'draft', cards: [BREATH], status: VariantStatusEnum.D });
    const blank = variant({ id: 'blank', cards: [BREATH], description: ' ' });
    expect(pickExplainedVariant(example, [otherExample, draft, blank])).toBeUndefined();
  });
});

describe('cardSwap', () => {
  test('names the cards each variant uses that the other does not', () => {
    const explained = variant({ id: 'twin', cards: [BREATH, PURPHOROS, RAZORKIN] });
    expect(cardSwap(example, explained)).toEqual({ inExample: ['Enduring Courage'], inExplained: [PURPHOROS.name] });
  });

  test('names the templates too', () => {
    const withTemplate = variant({ id: 'a', cards: [BREATH], templates: [{ id: 1, name: 'A haste enabler' }] });
    const withCard = variant({ id: 'b', cards: [BREATH, COURAGE] });
    expect(cardSwap(withTemplate, withCard)).toEqual({ inExample: ['A haste enabler'], inExplained: [COURAGE.name] });
  });
});

describe('findExplainedVariant', () => {
  function stubApi(pages: Variant[][]) {
    const variantsList = vi.fn();
    pages.forEach((results) => variantsList.mockResolvedValueOnce({ results }));
    return { api: { variantsList } as unknown as VariantsApi, variantsList };
  }

  test('finds the near twin with a single call', async () => {
    const twin = variant({ id: 'twin', cards: [BREATH, PURPHOROS, RAZORKIN] });
    const { api, variantsList } = stubApi([[twin]]);
    expect(await findExplainedVariant(api, example)).toBe(twin);
    expect(variantsList).toHaveBeenCalledTimes(1);
    expect(variantsList).toHaveBeenCalledWith(
      expect.objectContaining({ groupByCombo: false, q: `variant:"${example.id}" ${nearTwinQuery(example)}` }),
    );
  });

  test('falls back to the explained variants of the whole group', async () => {
    const popular = variant({ id: 'popular', cards: [PURPHOROS] });
    const { api, variantsList } = stubApi([[], [popular]]);
    expect(await findExplainedVariant(api, example)).toBe(popular);
    expect(variantsList).toHaveBeenLastCalledWith(
      expect.objectContaining({ q: `variant:"${example.id}" -is:example` }),
    );
  });

  test('falls back to the whole group when many cards make the query too long', async () => {
    const popular = variant({ id: 'popular', cards: [PURPHOROS] });
    const { api, variantsList } = stubApi([]);
    const tooLong = JSON.stringify({ q: ['Search query is too long.'] });
    variantsList.mockRejectedValueOnce(new ResponseError(new Response(tooLong, { status: 400 })));
    variantsList.mockResolvedValueOnce({ results: [popular] });
    expect(await findExplainedVariant(api, example)).toBe(popular);
  });

  test('asks nothing more of an API that is failing', async () => {
    const { api, variantsList } = stubApi([]);
    variantsList.mockRejectedValue(new ResponseError(new Response('', { status: 503 })));
    await expect(findExplainedVariant(api, example)).rejects.toBeInstanceOf(ResponseError);
    expect(variantsList).toHaveBeenCalledTimes(1);
  });

  test('asks the group once for a single card example', async () => {
    const { api, variantsList } = stubApi([[]]);
    expect(await findExplainedVariant(api, variant({ id: '3259', cards: [BREATH] }))).toBeNull();
    expect(variantsList).toHaveBeenCalledTimes(1);
    expect(variantsList).toHaveBeenCalledWith(expect.objectContaining({ q: 'variant:"3259" -is:example' }));
  });
});
