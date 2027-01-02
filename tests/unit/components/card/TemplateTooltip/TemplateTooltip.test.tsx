import React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { TemplateInVariant } from '@space-cow-media/spellbook-client';
import TemplateTooltip from 'components/card/TemplateTooltip/TemplateTooltip';
import { ReplacementCard } from 'lib/card/replacements';

const { cachedTemplateReplacements } = vi.hoisted(() => ({ cachedTemplateReplacements: vi.fn() }));

vi.mock('lib/card/templateReplacementsCache', () => ({ cachedTemplateReplacements }));

const ROTATION_MS = 2000;
const template = { template: { id: 1, name: 'Mana Rock' } } as unknown as TemplateInVariant;

const replacement = (name: string, spoiler: boolean): ReplacementCard => ({
  id: name,
  cardId: null,
  oracleId: null,
  name,
  images: [`https://cards.scryfall.io/${encodeURIComponent(name)}.webp`],
  spoiler,
});

const image = (name: string) => screen.getByAltText(`Template replacement: ${name}`);
const card = (name: string) => image(name).parentElement!;
const loadImages = () =>
  screen.getAllByAltText(/^Template replacement: /).forEach((replacementImage) => fireEvent.load(replacementImage));
const wait = (milliseconds: number) => act(() => vi.advanceTimersByTimeAsync(milliseconds));

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

test('moves on from a spoiler without ever revealing it', async () => {
  cachedTemplateReplacements.mockResolvedValue({
    results: [replacement('Upcoming Rock', true), replacement('Basalt Monolith', false)],
    page: 0,
    count: 2,
  });
  render(<TemplateTooltip template={template}>a mana rock</TemplateTooltip>);
  fireEvent.mouseMove(screen.getByText('a mana rock'));
  await wait(0);
  loadImages();

  expect(card('Upcoming Rock')).toHaveClass(/currentCard/, /fogged/);
  expect(screen.getByText('Click to see 2 possible replacements')).toBeVisible();
  expect(screen.queryByText(/show every spoiler/)).not.toBeInTheDocument();

  await wait(ROTATION_MS);
  expect(card('Basalt Monolith')).toHaveClass(/currentCard/);
  expect(card('Basalt Monolith')).not.toHaveClass(/fogged/);

  await wait(ROTATION_MS * 5);
  expect(card('Upcoming Rock')).toHaveClass(/currentCard/, /fogged/);
});
