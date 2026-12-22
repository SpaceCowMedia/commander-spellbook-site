import { describe, expect, test } from 'vitest';
import { BracketReason, BracketVerdict, RuleEnum, VerdictEnum } from '@space-cow-media/spellbook-client';
import {
  BRACKET_RULES,
  bracketHeadline,
  bracketHeadlineText,
  formatBrackets,
  gameChangerCategoryNames,
  reasonBracketsText,
  sortReasons,
  summarizeVerdicts,
} from 'lib/bracket/brackets';

const VERDICT_LETTERS: Record<string, VerdictEnum> = {
  A: VerdictEnum.Allowed,
  J: VerdictEnum.JudgementCall,
  N: VerdictEnum.NotAllowed,
};

function verdicts(pattern: string): BracketVerdict[] {
  return [...pattern].map((letter, index) => ({ bracket: index + 1, verdict: VERDICT_LETTERS[letter] }));
}

function reason(rule: RuleEnum, notAllowed: number[], judgementCall: number[] = []): BracketReason {
  return { rule, notAllowed, judgementCall, cards: [], variants: [] };
}

describe('formatBrackets', () => {
  test.each([
    [[4], '4'],
    [[1, 2, 3], '1–3'],
    [[3, 1, 2, 5], '1–3 and 5'],
    [[1, 3, 5], '1, 3, and 5'],
    [[2, 2, 3], '2–3'],
  ])('%j reads %s', (brackets, text) => {
    expect(formatBrackets(brackets)).toBe(text);
  });
});

describe('bracketHeadline', () => {
  test('leads with the lowest allowed bracket, beside its judgement calls', () => {
    const { bracket, judgementCalls } = bracketHeadline(verdicts('JJJAA'));
    expect(bracket?.bracket).toBe(4);
    expect(bracket?.name).toBe('High-Power');
    expect(judgementCalls).toEqual([1, 2, 3]);
    expect(bracketHeadlineText(verdicts('JJJAA'))).toBe('Bracket 4 (High-Power), brackets 1–3 are a judgement call');
  });

  test('names the bracket alone when there are no judgement calls', () => {
    expect(bracketHeadlineText(verdicts('AAAAA'))).toBe('Bracket 1 (Exhibition)');
    expect(bracketHeadlineText(verdicts('NNJAA'))).toBe('Bracket 4 (High-Power), bracket 3 is a judgement call');
  });

  test('leads with a judgement call when no bracket allows the combo', () => {
    const { bracket, judgementCalls } = bracketHeadline(verdicts('NNNJN'));
    expect(bracket?.bracket).toBe(4);
    expect(judgementCalls).toEqual([]);
  });

  test('has no bracket when every bracket rules the combo out', () => {
    expect(bracketHeadline(verdicts('NNNNN')).bracket).toBeUndefined();
    expect(bracketHeadlineText(verdicts('NNNNN'))).toBe('Not allowed in any bracket');
  });
});

test('summarizeVerdicts lists every verdict', () => {
  expect(summarizeVerdicts(verdicts('NNJAA'))).toBe(
    'Allowed in brackets 4–5, a judgement call in bracket 3, not allowed in brackets 1–2.',
  );
  expect(summarizeVerdicts(verdicts('NNNNN'))).toBe('Not allowed in any bracket.');
});

test('reasonBracketsText names the brackets ruled out and those left to a judgement call', () => {
  expect(reasonBracketsText(reason(RuleEnum.Lock, [1, 2], [3]))).toBe(
    'Not allowed in brackets 1–2, a judgement call in bracket 3',
  );
  expect(reasonBracketsText(reason(RuleEnum.WinFromOnePermanent, [], [1, 2, 3]))).toBe(
    'A judgement call in brackets 1–3',
  );
});

test('sortReasons puts the reasons ruling out the most brackets first', () => {
  const sorted = sortReasons([
    reason(RuleEnum.WinFromOnePermanent, [], [1, 2, 3]),
    reason(RuleEnum.BannedCards, [1, 2, 3, 4, 5]),
    reason(RuleEnum.Lock, [1, 2], [3]),
    reason(RuleEnum.TwoCardCombo, [1, 2, 3]),
  ]);
  expect(sorted.map(({ rule }) => rule)).toEqual([
    RuleEnum.BannedCards,
    RuleEnum.TwoCardCombo,
    RuleEnum.Lock,
    RuleEnum.WinFromOnePermanent,
  ]);
});

test('every rule the backend can give has a wording', () => {
  for (const rule of Object.values(RuleEnum)) {
    expect(BRACKET_RULES[rule].title).not.toBe('');
  }
});

test('gameChangerCategoryNames uses the names of the official list', () => {
  expect(gameChangerCategoryNames(['fastmana', 'tutor'])).toEqual(['Permanent Fast Mana', 'Tutors']);
  expect(gameChangerCategoryNames(null)).toEqual([]);
});
