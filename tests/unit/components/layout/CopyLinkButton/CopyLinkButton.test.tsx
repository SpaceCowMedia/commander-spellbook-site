import React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import CopyLinkButton from 'components/layout/CopyLinkButton/CopyLinkButton';

const writeText = vi.fn();

beforeEach(() => {
  vi.useFakeTimers();
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
});

afterEach(() => {
  vi.useRealTimers();
  Reflect.deleteProperty(navigator, 'clipboard');
});

test('keeps the notification on the page only while it shows', () => {
  render(
    <CopyLinkButton link="https://example.com/combo/1-2" className="" subject="Combo" analyticsCategory="Combo">
      Copy
    </CopyLinkButton>,
  );
  expect(screen.queryAllByText(/copied to your clipboard/)).toHaveLength(0);

  fireEvent.click(screen.getByRole('button'));
  expect(writeText).toHaveBeenCalledWith('https://example.com/combo/1-2');
  expect(screen.getByRole('alert')).toHaveTextContent('Combo link copied to your clipboard');

  act(() => vi.advanceTimersByTime(3000));
  expect(screen.queryAllByText(/copied to your clipboard/)).toHaveLength(0);
});
