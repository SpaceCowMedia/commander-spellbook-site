import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { ResponseError, Variant, VariantsApi } from '@space-cow-media/spellbook-client';
import DeckCombos from 'components/findMyCombos/DeckCombos/DeckCombos';

vi.mock('components/search/ComboResults/ComboResults', () => ({
  default: ({ results }: { results: Variant[] }) => <div>{results.map((combo) => combo.id).join(', ')}</div>,
}));

const results = {
  identity: 'U',
  included: [],
  includedByChangingCommanders: [],
  almostIncluded: [],
  almostIncludedByChangingCommanders: [],
  almostIncludedByAddingColors: [],
  almostIncludedByAddingColorsAndChangingCommanders: [],
};
const commanderCombos = { query: 'card:"Urza"', combos: [{ id: 'first' } as Variant], count: 1000 };
const overloaded = () => new ResponseError(new Response('', { status: 503 }));

beforeEach(() => {
  vi.spyOn(console, 'warn').mockImplementation(() => {});
});

afterEach(() => {
  vi.restoreAllMocks();
});

test('says why the next page did not arrive, until it does', async () => {
  const variantsList = vi.spyOn(VariantsApi.prototype, 'variantsList').mockRejectedValueOnce(overloaded());
  render(<DeckCombos results={results} commanderCombos={commanderCombos} query="" />);
  const [next] = screen.getAllByRole('button', { name: 'Next page' });

  fireEvent.click(next);
  expect(await screen.findByRole('alert')).toHaveTextContent('The server is temporarily unavailable.');
  expect(screen.getByText('first')).toBeInTheDocument();

  variantsList.mockResolvedValueOnce({
    results: [{ id: 'second' } as Variant],
    next: null,
    previous: null,
    count: null,
  });
  fireEvent.click(next);
  expect(await screen.findByText('second')).toBeInTheDocument();
  await waitFor(() => expect(screen.queryByRole('alert')).not.toBeInTheDocument());
});

test('goes back to the order listed when another one could not be loaded', async () => {
  vi.spyOn(VariantsApi.prototype, 'variantsList').mockRejectedValueOnce(overloaded());
  render(<DeckCombos results={results} commanderCombos={commanderCombos} query="" />);
  const sort = screen.getByLabelText<HTMLSelectElement>('Change how combos are sorted');
  const listed = sort.value;

  fireEvent.change(sort, { target: { value: 'created' } });
  expect(sort).toHaveValue('created');
  expect(await screen.findByRole('alert')).toBeInTheDocument();
  expect(sort).toHaveValue(listed);
});

test('says why the combos of the commanders are missing', () => {
  render(<DeckCombos results={results} commanderCombosError="Too many search parameters." query="" />);
  expect(screen.getByRole('alert')).toHaveTextContent(
    'The combos using your commanders could not be loaded. Too many search parameters.',
  );
});
