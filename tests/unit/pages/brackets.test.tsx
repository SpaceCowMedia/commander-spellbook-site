import React from 'react';
import { render } from '@testing-library/react';
import { beforeEach, expect, test, vi } from 'vitest';
import { RuleEnum } from '@space-cow-media/spellbook-client';
import { BRACKET_RULES } from 'lib/bracket/brackets';
import BracketGuide from 'pages/brackets';

vi.mock('components/layout/SpellbookHead/SpellbookHead', () => ({ default: () => null }));

beforeEach(() => {
  render(<BracketGuide />);
});

test.each(Object.values(RuleEnum))('explains %s under the name the site gives it', (rule) => {
  const name = document.getElementById(rule)?.querySelector('b')?.textContent;
  expect(name?.toLowerCase()).toBe(BRACKET_RULES[rule].title.toLowerCase());
});

test('has no jump to a missing entry', () => {
  const jumps = [...document.querySelectorAll('a[href^="#"]')].map((link) => link.getAttribute('href')!.slice(1));
  expect(jumps).not.toHaveLength(0);
  expect(jumps.filter((id) => !document.getElementById(id))).toEqual([]);
});
