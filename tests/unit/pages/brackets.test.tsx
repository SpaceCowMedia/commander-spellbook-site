import React from 'react';
import { cleanup, render } from '@testing-library/react';
import { beforeEach, expect, test, vi } from 'vitest';
import { RuleEnum } from '@space-cow-media/spellbook-client';
import { BRACKET_RULES } from 'lib/bracket/brackets';
import BracketGuide from 'pages/brackets';

const { router } = vi.hoisted(() => ({ router: { asPath: '/brackets/' } }));

vi.mock('next/router', () => ({ useRouter: () => router }));
vi.mock('components/layout/SpellbookHead/SpellbookHead', () => ({ default: () => null }));

beforeEach(() => {
  router.asPath = '/brackets/';
  render(<BracketGuide />);
});

test.each(Object.values(RuleEnum))('explains %s with its name and the brackets it affects', (rule) => {
  const entry = document.getElementById(rule);
  expect(entry?.querySelector('h3')).toHaveTextContent(BRACKET_RULES[rule].title);
  expect(entry).toHaveTextContent(/not allowed in brackets|a judgement call in brackets/i);
});

test('has no jump to a missing entry', () => {
  const jumps = [...document.querySelectorAll('a[href^="#"]')].map((link) => link.getAttribute('href')!.slice(1));
  expect(jumps).not.toHaveLength(0);
  expect(jumps.filter((id) => !document.getElementById(id))).toEqual([]);
});

test('highlights only the rule the address points to', () => {
  const highlighted = () => [...document.querySelectorAll('[class*="target"]')].map(({ id }) => id);
  expect(highlighted()).toEqual([]);

  cleanup();
  router.asPath = '/brackets/#lock';
  render(<BracketGuide />);
  expect(highlighted()).toEqual(['lock']);
});
