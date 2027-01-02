import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, test } from 'vitest';
import HoverPreview from 'components/layout/HoverPreview/HoverPreview';

test('previews what the keyboard is on until it moves on or Escape is pressed', async () => {
  const user = userEvent.setup();
  render(
    <HoverPreview preview={<span>A preview</span>}>
      <button>Basalt Monolith</button>
    </HoverPreview>,
  );
  expect(screen.getByText('A preview')).not.toBeVisible();

  await user.tab();
  expect(screen.getByRole('button', { name: 'Basalt Monolith' })).toHaveFocus();
  expect(screen.getByText('A preview')).toBeVisible();

  await user.keyboard('{Escape}');
  expect(screen.getByText('A preview')).not.toBeVisible();

  await user.tab({ shift: true });
  await user.tab();
  expect(screen.getByText('A preview')).toBeVisible();
  await user.tab();
  expect(screen.getByText('A preview')).not.toBeVisible();
});
