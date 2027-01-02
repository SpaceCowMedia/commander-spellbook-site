import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import { ResponseError, Variant, VariantsApi } from '@space-cow-media/spellbook-client';
import ComboExplorer from 'components/search/ComboExplorer/ComboExplorer';

vi.mock('components/search/ComboResults/ComboResults', () => ({
  default: ({ results }: { results: Variant[] }) => <div data-testid="results">{results.length}</div>,
}));

const combos = (length: number) => Array.from({ length }, (_, index) => ({ id: `${index}` }) as Variant);

const mockResponse = (length: number, count: number) =>
  vi
    .spyOn(VariantsApi.prototype, 'variantsList')
    .mockResolvedValueOnce({ results: combos(length), next: null, previous: null, count });

const variantsOfCombo = {
  id: 'combo-variants',
  title: 'Variants of this combo',
  note: (count: number) => `${count} other variants`,
  noun: 'variant',
  query: 'variant:"1-2" -sid:"1-2"',
  searchQuery: 'variant:"1-2"',
};

afterEach(() => {
  vi.restoreAllMocks();
});

test('loads the first combos by itself, and leaves the rest to the search', async () => {
  const variantsList = mockResponse(24, 31);
  render(<ComboExplorer {...variantsOfCombo} count={25} searchCount={28} />);

  expect(await screen.findByText('31 other variants')).toBeInTheDocument();
  expect(screen.getByTestId('results')).toHaveTextContent('24');
  expect(screen.getByRole('link', { name: 'View all 28 variants in the search' })).toBeInTheDocument();
  expect(screen.queryByRole('button')).not.toBeInTheDocument();
  expect(variantsList).toHaveBeenCalledExactlyOnceWith(
    expect.objectContaining({ q: variantsOfCombo.query, groupByCombo: false, limit: 24, count: true }),
  );
});

test('starts from the combos it is given, and views them all in the search with the same sorting', async () => {
  const variantsList = mockResponse(24, 1308);
  render(<ComboExplorer {...variantsOfCombo} count={1308} initialCombos={combos(24)} />);

  expect(screen.getByTestId('results')).toHaveTextContent('24');
  expect(variantsList).not.toHaveBeenCalled();

  fireEvent.change(screen.getByLabelText('Change how variants are sorted'), { target: { value: 'created' } });
  await vi.waitFor(() =>
    expect(variantsList).toHaveBeenCalledWith(
      expect.objectContaining({ ordering: expect.stringMatching(/^-created,/) }),
    ),
  );
  const viewAll = screen.getByRole('link', { name: 'View all 1,308 variants in the search' });
  expect(viewAll).toHaveTextContent('View all 1,308');
  expect(viewAll).toHaveAttribute(
    'href',
    expect.stringContaining('?q=variant%3A%221-2%22&groupByCombo=false&sort=created&order=auto'),
  );
});

test('views them all with the query of the list unless given another one', () => {
  render(<ComboExplorer {...variantsOfCombo} searchQuery={undefined} count={24} initialCombos={combos(24)} />);
  const viewAll = new URL(screen.getByRole<HTMLAnchorElement>('link', { name: /^View all/ }).href);
  expect(viewAll.searchParams.get('q')).toBe(variantsOfCombo.query);
});

test('keeps the list shown until the one sorted otherwise arrives', async () => {
  let arrive = () => {};
  const page = { results: combos(5), next: null, previous: null, count: 5 };
  vi.spyOn(VariantsApi.prototype, 'variantsList').mockReturnValueOnce(
    new Promise((resolve) => (arrive = () => resolve(page))),
  );
  render(<ComboExplorer {...variantsOfCombo} count={24} initialCombos={combos(24)} />);
  fireEvent.change(screen.getByLabelText('Change how variants are sorted'), { target: { value: 'created' } });
  expect(screen.getByTestId('results')).toHaveTextContent('24');
  arrive();
  await vi.waitFor(() => expect(screen.getByTestId('results')).toHaveTextContent('5'));
});

test('can be retried when it fails to load', async () => {
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  const throttled = new ResponseError(new Response('', { status: 429, headers: { 'Retry-After': '30' } }));
  const variantsList = vi.spyOn(VariantsApi.prototype, 'variantsList').mockRejectedValueOnce(throttled);
  render(<ComboExplorer {...variantsOfCombo} count={3} />);
  const alert = await screen.findByRole('alert');
  expect(alert).toHaveTextContent('The variants could not be loaded.');
  expect(alert).toHaveTextContent('Please wait 30 seconds and try again.');

  variantsList.mockResolvedValueOnce({ results: combos(3), next: null, previous: null, count: 3 });
  fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
  await vi.waitFor(() => expect(screen.getByTestId('results')).toHaveTextContent('3'));
  await vi.waitFor(() => expect(screen.queryByText(/could not be loaded/)).not.toBeInTheDocument());
});

test('offers no search for a single combo', () => {
  render(<ComboExplorer {...variantsOfCombo} count={1} initialCombos={combos(1)} />);
  expect(screen.queryByRole('link')).not.toBeInTheDocument();
});
