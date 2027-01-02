import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, test, vi } from 'vitest';
import AutocompleteInput, { AutoCompleteOption } from 'components/search/AutocompleteInput/AutocompleteInput';
import normalizeStringInput from 'lib/text/normalizeStringInput';

const OPTIONS: AutoCompleteOption[] = ['Ruthless', 'Spicy', 'Powerful'].map((tag) => ({
  value: tag,
  label: tag,
  normalizedValue: normalizeStringInput(tag),
  normalizedLabel: normalizeStringInput(tag),
}));

const LOOKUP_TIMEOUT = { timeout: 3000 };

function renderInput(props: Partial<React.ComponentProps<typeof AutocompleteInput>> = {}) {
  const onSelect = vi.fn();
  render(<AutocompleteInput value="" inputId="tag" autocompleteOptions={OPTIONS} onSelect={onSelect} {...props} />);
  return { onSelect, input: screen.getByRole('combobox') };
}

function suggestions() {
  return screen.queryAllByRole('option').map((item) => item.textContent);
}

test('lists the typed text last, after the matching suggestions', async () => {
  const user = userEvent.setup();
  const { input } = renderInput({ acceptsAnyText: true });
  await user.type(input, 'u');
  await waitFor(() => expect(suggestions()).toEqual(['Ruthless', 'Powerful', 'Use "u"']), LOOKUP_TIMEOUT);
});

test('offers only the typed text when nothing matches', async () => {
  const user = userEvent.setup();
  const { input } = renderInput({ acceptsAnyText: true });
  await user.type(input, 'zz');
  await waitFor(() => expect(suggestions()).toEqual(['Use "zz"']), LOOKUP_TIMEOUT);
});

test('keeps the typed text and closes the list when it is chosen', async () => {
  const user = userEvent.setup();
  const { input, onSelect } = renderInput({ acceptsAnyText: true });
  await user.type(input, 'spi');
  await screen.findByText('Use "spi"', undefined, LOOKUP_TIMEOUT);
  await user.keyboard('{ArrowDown}{ArrowDown}{Enter}');
  expect(onSelect).toHaveBeenCalledWith('spi');
  expect(input).toHaveValue('spi');
  expect(suggestions()).toEqual([]);
  await new Promise((resolve) => setTimeout(resolve, 1200));
  expect(suggestions()).toEqual([]);
});

test('offers only the suggestions when the input takes nothing else', async () => {
  const user = userEvent.setup();
  const { input } = renderInput();
  await user.type(input, 'u');
  await waitFor(() => expect(suggestions()).toEqual(['Ruthless', 'Powerful']), LOOKUP_TIMEOUT);
});

test('points assistive technology to the option the arrow keys are on', async () => {
  const user = userEvent.setup();
  const { input } = renderInput({ label: 'Tag' });
  expect(input).toHaveAccessibleName('Tag');
  expect(input).toHaveAttribute('aria-expanded', 'false');

  await user.type(input, 'u');
  await waitFor(() => expect(input).toHaveAttribute('aria-expanded', 'true'), LOOKUP_TIMEOUT);
  await user.keyboard('{ArrowDown}{ArrowDown}');
  const option = screen.getByRole('option', { name: 'Powerful', selected: true });
  expect(input).toHaveAttribute('aria-activedescendant', option.id);
  expect(input).toHaveAttribute('aria-controls', screen.getByRole('listbox').id);

  await user.keyboard('{Escape}');
  expect(input).toHaveAttribute('aria-expanded', 'false');
  expect(input).toHaveValue('u');
});

test('keeps the focus in the input when an option is pressed', async () => {
  const user = userEvent.setup();
  const { input, onSelect } = renderInput();
  await user.type(input, 'u');
  await user.click(await screen.findByText('Powerful', undefined, LOOKUP_TIMEOUT));
  expect(onSelect).toHaveBeenCalledWith('Powerful');
  expect(input).toHaveFocus();
});

test('closes the list as soon as the focus leaves the input', async () => {
  const user = userEvent.setup();
  const { input } = renderInput();
  await user.type(input, 'u');
  await screen.findByText('Ruthless', undefined, LOOKUP_TIMEOUT);
  await user.tab();
  expect(suggestions()).toEqual([]);
});

test('lets Tab leave the input while nothing is suggested', async () => {
  const user = userEvent.setup();
  const { input, onSelect } = renderInput();
  await user.click(input);
  await user.tab();
  expect(input).not.toHaveFocus();
  expect(onSelect).not.toHaveBeenCalled();
});
