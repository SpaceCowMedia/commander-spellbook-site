import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeAll, expect, test, vi } from 'vitest';
import StyledSelect from 'components/ui/StyledSelect/StyledSelect';

const OPTIONS = ['Popularity', 'Salt', 'Price', 'Price per card'].map((label) => ({ value: label, label }));

// jsdom scrolls nothing
beforeAll(() => {
  Element.prototype.scrollIntoView = vi.fn();
  Element.prototype.scrollTo = vi.fn();
});

function renderSelect() {
  const onChange = vi.fn();
  render(<StyledSelect id="sort" label="Sort" options={OPTIONS} value="Popularity" onChange={onChange} />);
  return { onChange, select: screen.getByRole('combobox', { name: 'Sort' }) };
}

const list = () => screen.queryByRole('listbox', { name: 'Sort' });
const active = () => document.getElementById(list()!.getAttribute('aria-activedescendant')!)!.textContent;

test('chooses an option with the keyboard', async () => {
  const user = userEvent.setup();
  const { onChange, select } = renderSelect();
  await user.tab();
  await user.keyboard('{ArrowDown}');
  expect(list()).toHaveFocus();
  expect(active()).toBe('Popularity');

  await user.keyboard('{ArrowDown}');
  expect(active()).toBe('Salt');
  expect(onChange).not.toHaveBeenCalled();

  await user.keyboard('{Enter}');
  expect(onChange).toHaveBeenCalledExactlyOnceWith('Salt');
  expect(select).toHaveFocus();
  expect(select).toHaveValue('Salt');
  expect(list()).not.toBeInTheDocument();
});

test('finds an option by typing it, and leaves things as they are on Escape', async () => {
  const user = userEvent.setup();
  const { onChange, select } = renderSelect();
  await user.tab();
  await user.keyboard('{Enter}');
  await user.keyboard('price p');
  expect(active()).toBe('Price per card');

  await user.keyboard('{Escape}');
  expect(select).toHaveFocus();
  expect(select).toHaveValue('Popularity');
  expect(onChange).not.toHaveBeenCalled();
});

test('opens and closes with the mouse', async () => {
  const user = userEvent.setup();
  const { onChange, select } = renderSelect();
  await user.click(select);
  await user.click(screen.getAllByRole('option', { name: 'Price' }).at(-1)!);
  expect(onChange).toHaveBeenCalledExactlyOnceWith('Price');

  await user.click(select);
  expect(list()).toBeInTheDocument();
  await user.click(select);
  expect(list()).not.toBeInTheDocument();
});

test('leaves a touch to the picker of the device', () => {
  const { select } = renderSelect();
  fireEvent.pointerDown(select, { pointerType: 'touch' });
  expect(fireEvent.mouseDown(select)).toBe(true);
  expect(list()).not.toBeInTheDocument();
});
