import React from 'react';
import { render, screen } from '@testing-library/react';
import { beforeEach, expect, test, vi } from 'vitest';
import { EstimateBracketResult, RuleEnum, Variant, VerdictEnum } from '@space-cow-media/spellbook-client';
import DeckBracket from 'components/bracket/DeckBracket/DeckBracket';

const { fetchVariantsById } = vi.hoisted(() => ({ fetchVariantsById: vi.fn() }));

vi.mock('lib/bracket/reasonVariants', async (importOriginal) => ({
  ...(await importOriginal<typeof import('lib/bracket/reasonVariants')>()),
  fetchVariantsById,
}));

vi.mock('components/search/ComboResults/ComboResults', () => ({
  default: ({ results }: { results: Variant[] }) => <div>{results.map((combo) => combo.id).join(', ')}</div>,
}));

const estimate: EstimateBracketResult = {
  bracket: 4,
  verdicts: [1, 2, 3, 4, 5].map((bracket) => ({
    bracket,
    verdict: bracket < 4 ? VerdictEnum.NotAllowed : VerdictEnum.Allowed,
  })),
  reasons: [
    { rule: RuleEnum.TwoCardCombo, notAllowed: [1, 2, 3], judgementCall: [], cards: [], variants: ['1-2', '5-6'] },
    { rule: RuleEnum.GameChangers, notAllowed: [1, 2], judgementCall: [], cards: ['Rhystic Study'], variants: [] },
  ],
};

beforeEach(() => {
  fetchVariantsById.mockReset();
});

test('lists the combos of each reason, fetching only those the deck results lack', async () => {
  fetchVariantsById.mockResolvedValue([{ id: '5-6', uses: [] }]);
  render(<DeckBracket results={estimate} deckCombos={[{ id: '1-2', uses: [] } as unknown as Variant]} />);

  expect(document.getElementById('deck-bracket-name')).toHaveTextContent('High-Power');
  expect(document.getElementById('deck-bracket-reasons')).toHaveTextContent('Rhystic Study');
  const section = document.getElementById(`deck-bracket-${RuleEnum.TwoCardCombo}`)!;
  expect(section).toHaveTextContent('Two-card combo (2)');
  expect(await screen.findByText('1-2, 5-6')).toBeInTheDocument();
  expect(fetchVariantsById).toHaveBeenCalledTimes(1);
  expect(fetchVariantsById).toHaveBeenCalledWith(expect.anything(), ['5-6']);
});

test('makes no request when the deck results hold every combo', () => {
  render(
    <DeckBracket
      results={{ ...estimate, reasons: [estimate.reasons[0]] }}
      deckCombos={['1-2', '5-6'].map((id) => ({ id, uses: [] }) as unknown as Variant)}
    />,
  );
  expect(screen.getByText('1-2, 5-6')).toBeInTheDocument();
  expect(fetchVariantsById).not.toHaveBeenCalled();
});
