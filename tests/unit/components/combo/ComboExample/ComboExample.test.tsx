import React from 'react';
import { render, screen } from '@testing-library/react';
import axe from 'axe-core';
import { expect, test, vi } from 'vitest';
import { Variant, VariantStatusEnum } from '@space-cow-media/spellbook-client';
import ComboExample from 'components/combo/ComboExample/ComboExample';

vi.mock('components/search/ComboResults/ComboResults', () => ({
  default: ({ results }: { results: Variant[] }) => <div data-testid="explained-result">{results[0].id}</div>,
}));

function variant(id: string, cardNames: string[], variantCount = 1): Variant {
  return {
    id,
    status: VariantStatusEnum.E,
    variantCount,
    uses: cardNames.map((name, index) => ({
      card: { id: Number(id.split('-')[index]), name, faces: 1, typeLine: '', oracleId: name },
      quantity: 1,
      mustBeCommander: false,
    })),
    requires: [],
    includes: [],
  } as unknown as Variant;
}

const example = variant('3259-6486-7279', ['Breath of Fury', 'Enduring Courage', 'Razorkin Hordecaller'], 803);
const explained = variant('3259-3480-7279', ['Breath of Fury', 'Purphoros, Bronze-Blooded', 'Razorkin Hordecaller']);

async function accessibilityViolations(container: HTMLElement): Promise<string[]> {
  const { violations } = await axe.run(container, {
    rules: { 'color-contrast': { enabled: false }, region: { enabled: false } },
  });
  return violations.map((violation) => `${violation.id}: ${violation.nodes.map((node) => node.html).join(' | ')}`);
}

test('sends to the variant that explains the example, naming the cards swapped', async () => {
  const { container } = render(<ComboExample combo={example} explained={explained} />);
  const section = screen.getByRole('region', { name: 'Steps' });
  expect(section).toHaveTextContent(
    'This combo is an example: it works like the combo below, with Enduring Courage in place of Purphoros, Bronze-Blooded, so follow its steps.',
  );
  expect(screen.getByTestId('explained-result')).toHaveTextContent(explained.id);
  expect(screen.getByRole('link', { name: 'See the steps →' })).toHaveAttribute('href', `/combo/${explained.id}`);
  expect(await accessibilityViolations(container)).toEqual([]);
});

test('leaves the swap out when the explained variant only adds cards', () => {
  const bigger = variant('3259-3480-6486-7279', [
    'Breath of Fury',
    'Purphoros, Bronze-Blooded',
    'Enduring Courage',
    'Razorkin Hordecaller',
  ]);
  render(<ComboExample combo={example} explained={bigger} />);
  expect(screen.getByRole('region', { name: 'Steps' })).toHaveTextContent(
    'This combo is an example: it works like the combo below, so follow its steps.',
  );
});

test('points to the other variants when none explains the example', async () => {
  const { container } = render(<ComboExample combo={example} explained={null} />);
  expect(screen.getByRole('region', { name: 'Steps' })).toHaveTextContent(
    'This combo is an example of a variant, so it has no steps of its own. See the other variants of this combo.',
  );
  expect(screen.getByRole('link', { name: 'See the other variants of this combo' })).toHaveAttribute(
    'href',
    `/search?q=variant%3A%22${example.id}%22&groupByCombo=false`,
  );
  expect(screen.queryByTestId('explained-result')).not.toBeInTheDocument();
  expect(await accessibilityViolations(container)).toEqual([]);
});

test('has no other variants to point to for a combo with a single variant', () => {
  render(<ComboExample combo={{ ...example, variantCount: 1 } as Variant} explained={null} />);
  expect(screen.queryByRole('link')).not.toBeInTheDocument();
});
