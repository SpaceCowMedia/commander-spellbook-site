import { describe, expect, test } from 'vitest';
import splitSteps from 'lib/submission/splitSteps';

const STEPS = ['Tap Basalt Monolith, adding {C}{C}{C}.', 'Pay {3} to untap it.', 'Repeat.'];

describe('splitSteps', () => {
  test.each([
    ['plain lines', STEPS.join('\n')],
    ['Windows line breaks, blank lines and spaces', ` ${STEPS.join(' \r\n\r\n  ')}\r\n`],
    ['1.', STEPS.map((step, index) => `${index + 1}. ${step}`).join('\n')],
    ['1. without a space', STEPS.map((step, index) => `${index + 1}.${step}`).join('\n')],
    ['1)', STEPS.map((step, index) => `${index + 1}) ${step}`).join('\n')],
    ['(1)', STEPS.map((step, index) => `(${index + 1}) ${step}`).join('\n')],
    ['1 -', STEPS.map((step, index) => `${index + 1} - ${step}`).join('\n')],
    ['Step 1:', STEPS.map((step, index) => `Step ${index + 1}: ${step}`).join('\n')],
    [
      'a tab after the number, as copied from a page',
      STEPS.map((step, index) => `\t${index + 1}.\t${step}`).join('\n'),
    ],
    ['numbers on lines of their own', STEPS.map((step, index) => `${index + 1}.\n${step}`).join('\n')],
  ])('splits a description into its steps: %s', (_, description) => {
    expect(splitSteps(description)).toEqual(STEPS);
  });

  test.each(['1. Cast Twiddle\n2. Repeat', 'step 1: Cast Twiddle\nstep 2: Repeat', 'Cast Twiddle \r\n\r\n Repeat'])(
    'splits steps that end without a full stop: %j',
    (description) => {
      expect(splitSteps(description)).toEqual(['Cast Twiddle', 'Repeat']);
    },
  );

  test('splits before a line that starts with a symbol', () => {
    expect(splitSteps('Untap all lands\n{T}: Add {G}')).toEqual(['Untap all lands', '{T}: Add {G}']);
  });

  test('splits after a full stop before a lowercase letter', () => {
    expect(splitSteps('Cast Twiddle. \nrepeat.')).toEqual(['Cast Twiddle.', 'repeat.']);
  });

  test('splits after a full stop within parentheses or quotes', () => {
    expect(splitSteps('Win the game. (Or draw it.)\nSay “go.”\nRepeat.')).toEqual([
      'Win the game. (Or draw it.)',
      'Say "go."',
      'Repeat.',
    ]);
  });

  test('joins the lines a step is wrapped into, and keeps its sentences together', () => {
    expect(splitSteps('Tap Basalt Monolith. Pay {3}\nto untap it.\nRepeat.')).toEqual([
      'Tap Basalt Monolith. Pay {3} to untap it.',
      'Repeat.',
    ]);
  });

  test.each([
    '{1}: Untap it.',
    '2 creatures attack.',
    '3-mana rocks tap.',
    '1.5 times the damage is dealt.',
    '-2: Draw.',
  ])('keeps a number that belongs to the step: %s', (step) => {
    expect(splitSteps(`Start.\n${step}`)).toEqual(['Start.', step]);
  });
});
