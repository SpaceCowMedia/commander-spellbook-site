import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, expect, test, vi } from 'vitest';
import {
  CardsApi,
  EstimateBracketResult,
  PaginatedCardDetailList,
  ResponseError,
  RuleEnum,
  Variant,
  VerdictEnum,
} from '@space-cow-media/spellbook-client';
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

const cardsList = vi.spyOn(CardsApi.prototype, 'cardsList');

const withGameChangers = (...cards: string[]): EstimateBracketResult => ({
  ...estimate,
  reasons: [{ ...estimate.reasons[1], cards }],
});
const imageOf = (name: string) => `https://cards.scryfall.io/${encodeURIComponent(name)}.webp`;
const foundCards = (...names: string[]) =>
  ({
    results: names.map((name) => ({ name, spoiler: false, imageUriFrontNormal: imageOf(name) })),
  }) as unknown as PaginatedCardDetailList;

beforeEach(() => {
  fetchVariantsById.mockReset();
  cardsList.mockReset();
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

test('lists the combos it has when the others could not be loaded, saying so', async () => {
  const logged = vi.spyOn(console, 'warn').mockImplementation(() => {});
  fetchVariantsById.mockRejectedValue(new ResponseError(new Response('', { status: 503 })));
  render(<DeckBracket results={estimate} deckCombos={[{ id: '1-2', uses: [] } as unknown as Variant]} />);
  expect(await screen.findByRole('alert')).toHaveTextContent('The server is temporarily unavailable.');
  expect(screen.getByText('1-2')).toBeInTheDocument();
  logged.mockRestore();
});

test('says why there is no estimate instead of waiting for it', () => {
  render(<DeckBracket error="The server took too long to answer." />);
  expect(screen.getByRole('alert')).toHaveTextContent(
    'The estimate could not be loaded. The server took too long to answer.',
  );
  expect(fetchVariantsById).not.toHaveBeenCalled();
});

test('previews a game changer that is in none of the combos, fetching it on the first hover only', async () => {
  cardsList.mockResolvedValue(foundCards('Smothering Tithe'));
  render(<DeckBracket results={withGameChangers('Smothering Tithe')} />);
  expect(cardsList).not.toHaveBeenCalled();

  const user = userEvent.setup();
  const pill = screen.getByText('Smothering Tithe');
  await user.hover(pill);
  expect(await screen.findByAltText('Front Image')).toHaveAttribute('src', imageOf('Smothering Tithe'));
  await user.unhover(pill);
  await user.hover(pill);
  expect(cardsList).toHaveBeenCalledTimes(1);
  expect(cardsList).toHaveBeenCalledWith({ q: 'Smothering Tithe', limit: 1 });
});

test('previews a game changer that is in none of the combos on tap', async () => {
  cardsList.mockResolvedValue(foundCards('The One Ring'));
  render(<DeckBracket results={withGameChangers('The One Ring')} />);

  const pill = screen.getByText('The One Ring');
  const touch = { clientX: 10, clientY: 10 };
  fireEvent.touchStart(pill, { touches: [touch] });
  fireEvent.touchEnd(pill, { changedTouches: [touch] });
  expect(await screen.findByAltText('Front Image')).toHaveAttribute('src', imageOf('The One Ring'));
  expect(screen.getByAltText('Front Image')).toBeVisible();
});

test('asks again for a card that failed to load on the next hover', async () => {
  const logged = vi.spyOn(console, 'warn').mockImplementation(() => {});
  cardsList.mockRejectedValueOnce(new Error('offline')).mockResolvedValue(foundCards('Ancient Tomb'));
  render(<DeckBracket results={withGameChangers('Ancient Tomb')} />);

  const user = userEvent.setup();
  const pill = screen.getByText('Ancient Tomb');
  await user.hover(pill);
  await waitFor(() => expect(screen.queryByAltText('Card Back')).toBeNull());
  await user.unhover(pill);
  await user.hover(pill);
  expect(await screen.findByAltText('Front Image')).toHaveAttribute('src', imageOf('Ancient Tomb'));
  expect(logged).toHaveBeenCalledTimes(1);
  logged.mockRestore();
});

test('previews a card of the combos without fetching it', async () => {
  const [card] = foundCards('Rhystic Study').results;
  render(
    <DeckBracket
      results={withGameChangers('Rhystic Study')}
      deckCombos={[{ id: '1-2', uses: [{ card }] } as unknown as Variant]}
    />,
  );
  await userEvent.setup().hover(screen.getByText('Rhystic Study'));
  expect(await screen.findByAltText('Front Image')).toHaveAttribute('src', imageOf('Rhystic Study'));
  expect(cardsList).not.toHaveBeenCalled();
});
