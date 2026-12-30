import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, test } from 'vitest';
import { BracketReason, RuleEnum, VerdictEnum } from '@space-cow-media/spellbook-client';
import BracketInfo from 'components/bracket/BracketInfo/BracketInfo';

const VERDICTS = [VerdictEnum.NotAllowed, VerdictEnum.NotAllowed, VerdictEnum.JudgementCall, 'allowed', 'allowed'].map(
  (verdict, index) => ({ bracket: index + 1, verdict: verdict as VerdictEnum }),
);

const REASONS: BracketReason[] = [
  { rule: RuleEnum.GameChangers, notAllowed: [1, 2], judgementCall: [], cards: ['Rhystic Study'], variants: [] },
  { rule: RuleEnum.Lock, notAllowed: [1], judgementCall: [2, 3], cards: [], variants: [] },
  { rule: RuleEnum.ContextualTwoCardCombo, notAllowed: [], judgementCall: [1, 2, 3], cards: [], variants: [] },
];

function renderPanel() {
  render(<BracketInfo subject="combo" verdicts={VERDICTS} reasons={REASONS} />);
  return userEvent.setup();
}

const bar = (bracket: number) => screen.getByRole('button', { name: new RegExp(`^Bracket ${bracket},`) });
const details = () => {
  const described = document.querySelector('#combo-bracket-scale [aria-describedby]');
  return described && document.getElementById(described.getAttribute('aria-describedby')!);
};
const shownVerdicts = () =>
  [...document.querySelectorAll<HTMLElement>('#combo-bracket-reasons > li')].map((item) => [
    item.dataset.rule,
    item.dataset.shownVerdict,
  ]);

test('names each bar with its bracket and verdict', () => {
  renderPanel();
  expect(bar(3)).toHaveAccessibleName('Bracket 3, Clash: judgement call');
  expect(bar(4)).toHaveAccessibleName('Bracket 4, High-Power: allowed');
  expect(details()).toBeNull();
});

test('links each reason to its entry in the bracket guide', () => {
  renderPanel();
  expect(screen.getByRole('link', { name: 'Lock' })).toHaveAttribute(
    'href',
    expect.stringMatching(/^\/brackets\/?#lock$/),
  );
  expect(screen.getByRole('link', { name: /How we classify brackets/ })).toHaveAttribute(
    'href',
    expect.stringMatching(/^\/brackets\/?$/),
  );
});

test('previews a bracket on hover with the reasons that decide it', async () => {
  const user = renderPanel();
  await user.hover(bar(3));

  expect(details()).toHaveTextContent('3 · Clash');
  expect(details()).toHaveTextContent('A judgement call, because of');
  expect([...details()!.querySelectorAll('li')].map((item) => item.textContent)).toEqual([
    'Lock',
    'Contextual two-card combo',
  ]);
  expect(bar(3)).toHaveAttribute('aria-describedby', 'combo-bracket-scale-details-3');
  expect(shownVerdicts()).toEqual([
    [RuleEnum.GameChangers, VerdictEnum.Allowed],
    [RuleEnum.Lock, VerdictEnum.JudgementCall],
    [RuleEnum.ContextualTwoCardCombo, VerdictEnum.JudgementCall],
  ]);

  await user.unhover(bar(3));
  expect(details()).toBeNull();
  expect(shownVerdicts().every(([, verdict]) => verdict === undefined)).toBe(true);
});

test('names the judgement calls that a ruled out bracket would still face', async () => {
  const user = renderPanel();
  await user.hover(bar(2));

  expect(details()).toHaveTextContent('Not allowed, because of');
  expect(details()).toHaveTextContent('Game Changers');
  expect(details()).toHaveTextContent('Also a judgement call: Lock and Contextual two-card combo');
});

test('pins a bracket on click until it is clicked again or Escape is pressed', async () => {
  const user = renderPanel();
  await user.click(bar(4));
  await user.unhover(bar(4));

  expect(bar(4)).toHaveAttribute('aria-pressed', 'true');
  expect(details()).toHaveTextContent('4 · High-Power');
  expect(details()).toHaveTextContent('Allowed: nothing goes against it');
  expect(details()).toHaveTextContent('Pinned');
  expect(screen.getAllByText('No effect on bracket 4')).toHaveLength(REASONS.length);

  await user.click(bar(4));
  expect(bar(4)).toHaveAttribute('aria-pressed', 'false');

  await user.click(bar(1));
  await user.keyboard('{Escape}');
  expect(bar(1)).toHaveAttribute('aria-pressed', 'false');
});
