import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import { Variant, VariantsApi } from '@space-cow-media/spellbook-client';
import ComboExplorer from 'components/search/ComboExplorer/ComboExplorer';

vi.mock('components/search/ComboResults/ComboResults', () => ({
  default: ({ results }: { results: Variant[] }) => <div data-testid="results">{results.length}</div>,
}));

const combos = (length: number) => Array.from({ length }, (_, index) => ({ id: `${index}` }) as Variant);

function mockPages(...pages: { length: number; next: string | null; count?: number }[]) {
  const variantsList = vi.spyOn(VariantsApi.prototype, 'variantsList');
  pages.forEach(({ length, next, count = null }) =>
    variantsList.mockResolvedValueOnce({ results: combos(length), next, previous: null, count }),
  );
  return variantsList;
}

const variantsOfCombo = {
  id: 'combo-variants',
  title: 'Variants of this combo',
  note: (count: number) => `${count} other variants`,
  noun: 'variant',
  filter: { q: '-sid:"1-2"', variant: '1-2' },
  searchParameters: { variant: '1-2' },
};

afterEach(() => {
  vi.restoreAllMocks();
});

test('loads the first page by itself, then says how many more each click brings', async () => {
  const variantsList = mockPages({ length: 20, next: 'next', count: 27 }, { length: 7, next: null });
  render(<ComboExplorer {...variantsOfCombo} count={25} searchCount={28} />);

  fireEvent.click(await screen.findByRole('button', { name: 'Load 7 more' }));
  expect(screen.getByText('27 other variants')).toBeInTheDocument();
  expect(variantsList).toHaveBeenLastCalledWith(
    expect.objectContaining({ ...variantsOfCombo.filter, groupByCombo: false, offset: 20, count: false }),
  );

  await vi.waitFor(() => expect(screen.getByTestId('results')).toHaveTextContent('27'));
  expect(screen.queryByRole('button')).not.toBeInTheDocument();
  expect(variantsList).toHaveBeenCalledTimes(2);
});

test('starts from the combos it is given, and views them all in the search with the same sorting', async () => {
  const variantsList = mockPages({ length: 20, next: 'next', count: 1308 });
  render(<ComboExplorer {...variantsOfCombo} count={1308} initialCombos={combos(20)} />);

  expect(screen.getByRole('button', { name: 'Load 20 more' })).toBeInTheDocument();
  expect(variantsList).not.toHaveBeenCalled();

  fireEvent.change(screen.getByLabelText('Change how variants are sorted'), { target: { value: 'created' } });
  await screen.findByRole('button', { name: 'Load 20 more' });
  expect(variantsList).toHaveBeenCalledWith(
    expect.objectContaining({ offset: 0, ordering: expect.stringMatching(/^-created,/) }),
  );
  const viewAll = screen.getByRole('link', { name: 'View all 1,308 variants in the search' });
  expect(viewAll).toHaveTextContent('View all 1,308');
  expect(viewAll).toHaveAttribute(
    'href',
    expect.stringContaining('?variant=1-2&groupByCombo=false&sort=created&order=auto'),
  );
});

test('can be retried when the first page fails to load', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
  const variantsList = vi.spyOn(VariantsApi.prototype, 'variantsList').mockRejectedValueOnce(new Error('offline'));
  render(<ComboExplorer {...variantsOfCombo} count={3} />);
  await screen.findByText('The variants could not be loaded, please try again.');

  variantsList.mockResolvedValueOnce({ results: combos(3), next: null, previous: null, count: 3 });
  fireEvent.click(screen.getByRole('button', { name: 'Load 3 more' }));
  await vi.waitFor(() => expect(screen.getByTestId('results')).toHaveTextContent('3'));
  expect(screen.queryByText(/could not be loaded/)).not.toBeInTheDocument();
});

test('offers no search for a single combo', () => {
  render(<ComboExplorer {...variantsOfCombo} count={1} initialCombos={combos(1)} />);
  expect(screen.queryByRole('link')).not.toBeInTheDocument();
});
