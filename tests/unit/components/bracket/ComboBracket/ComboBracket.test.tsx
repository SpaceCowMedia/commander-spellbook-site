import React from 'react';
import { render, screen } from '@testing-library/react';
import { beforeEach, expect, test, vi } from 'vitest';
import {
  BracketReason,
  ResponseError,
  RuleEnum,
  Variant,
  VariantDetail,
  VerdictEnum,
} from '@space-cow-media/spellbook-client';
import ComboBracket from 'components/bracket/ComboBracket/ComboBracket';

const { fetchVariantsById } = vi.hoisted(() => ({ fetchVariantsById: vi.fn() }));

vi.mock('lib/bracket/reasonVariants', async (importOriginal) => ({
  ...(await importOriginal<typeof import('lib/bracket/reasonVariants')>()),
  fetchVariantsById,
}));

vi.mock('components/search/ComboResults/ComboResults', () => ({
  default: ({ results }: { results: Variant[] }) => (
    <ul data-testid="other-combos">
      {results.map((combo) => (
        <li key={combo.id}>{combo.id}</li>
      ))}
    </ul>
  ),
}));

function combo(id: string, reasons: BracketReason[], pattern: string): VariantDetail {
  const verdicts = { A: VerdictEnum.Allowed, J: VerdictEnum.JudgementCall, N: VerdictEnum.NotAllowed };
  return {
    id,
    bracket: 1,
    bracketReasons: reasons,
    bracketVerdicts: [...pattern].map((letter, index) => ({
      bracket: index + 1,
      verdict: verdicts[letter as keyof typeof verdicts],
    })),
    uses: [
      { card: { id: 1, name: 'Basalt Monolith', faces: 1, typeLine: 'Artifact', oracleId: 'a' }, quantity: 1 },
      { card: { id: 2, name: 'Mesmeric Orb', faces: 1, typeLine: 'Artifact', oracleId: 'b' }, quantity: 1 },
    ],
  } as unknown as VariantDetail;
}

beforeEach(() => {
  fetchVariantsById.mockReset();
});

test('shows the verdicts and reasons of the combo itself without fetching anything', () => {
  render(
    <ComboBracket
      combo={combo(
        '1-2',
        [
          {
            rule: RuleEnum.WinFromOnePermanent,
            notAllowed: [],
            judgementCall: [1, 2, 3],
            cards: [],
            variants: ['1-2'],
          },
        ],
        'JJJAA',
      )}
    />,
  );

  expect(document.getElementById('combo-bracket-name')).toHaveTextContent('High-Power');
  expect(document.getElementById('combo-bracket-judgement-calls')).toHaveTextContent(
    'Brackets 1–3 are a judgement call',
  );
  const bars = document.querySelectorAll<HTMLElement>('#combo-bracket-scale [data-bracket]');
  expect([...bars].map((bar) => bar.dataset.verdict)).toEqual([
    'judgement_call',
    'judgement_call',
    'judgement_call',
    'allowed',
    'allowed',
  ]);
  const reasons = [...document.querySelectorAll<HTMLElement>('#combo-bracket-reasons > li')];
  expect(reasons).toHaveLength(1);
  expect(reasons[0]).toHaveTextContent('Win from one permanent');
  expect(reasons[0]).toHaveTextContent('A judgement call in brackets 1–3');
  expect(screen.getByText('Allowed in brackets 4–5, a judgement call in brackets 1–3.')).toHaveClass('sr-only');
  expect(document.getElementById('combo-bracket-raised')).toBeNull();
  expect(fetchVariantsById).not.toHaveBeenCalled();
});

test('names the cards of a reason and fetches the other combos they make once', async () => {
  fetchVariantsById.mockResolvedValue([{ id: '1-3' }]);
  render(
    <ComboBracket
      combo={combo(
        '1-2',
        [
          {
            rule: RuleEnum.GameChangers,
            notAllowed: [1, 2],
            judgementCall: [],
            cards: ['Basalt Monolith'],
            variants: [],
          },
          { rule: RuleEnum.TwoCardCombo, notAllowed: [1, 2, 3], judgementCall: [], cards: [], variants: ['1-3'] },
        ],
        'NNNAA',
      )}
    />,
  );

  const reasons = [...document.querySelectorAll<HTMLElement>('#combo-bracket-reasons > li')];
  expect(reasons.map((item) => item.dataset.rule)).toEqual([RuleEnum.TwoCardCombo, RuleEnum.GameChangers]);
  expect(reasons[0]).toHaveTextContent('From 1 other combo that these cards make');
  expect(reasons[1]).toHaveTextContent('Basalt Monolith');
  expect(document.getElementById('combo-bracket-raised')).toHaveTextContent(
    'also make 1 other combo, which counts toward its bracket',
  );
  expect(await screen.findByTestId('other-combos')).toHaveTextContent('1-3');
  expect(fetchVariantsById).toHaveBeenCalledTimes(1);
  expect(fetchVariantsById).toHaveBeenCalledWith(expect.anything(), ['1-3']);
});

test('says why the other combos could not be loaded', async () => {
  const logged = vi.spyOn(console, 'warn').mockImplementation(() => {});
  fetchVariantsById.mockRejectedValue(new ResponseError(new Response('', { status: 503 })));
  const reason = {
    rule: RuleEnum.TwoCardCombo,
    notAllowed: [1, 2, 3],
    judgementCall: [],
    cards: [],
    variants: ['1-3'],
  };
  render(<ComboBracket combo={combo('1-2', [reason], 'NNNAA')} />);
  expect(await screen.findByRole('alert')).toHaveTextContent(
    'These combos could not be loaded. The server is temporarily unavailable.',
  );
  logged.mockRestore();
});

test('says when no bracket allows the combo', () => {
  render(
    <ComboBracket
      combo={combo(
        '1-2',
        [
          {
            rule: RuleEnum.BannedCards,
            notAllowed: [1, 2, 3, 4, 5],
            judgementCall: [],
            cards: ['Mesmeric Orb'],
            variants: [],
          },
        ],
        'NNNNN',
      )}
    />,
  );
  expect(document.getElementById('combo-bracket-name')).toHaveTextContent('No bracket');
  expect(document.getElementById('combo-bracket')).toHaveTextContent('Not allowed in any bracket');
});
