import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, test, vi } from 'vitest';
import UserDropdown from 'components/ui/UserDropdown/UserDropdown';

vi.mock('services/cookie.service', () => ({
  default: { get: (name: string) => ({ csbJwt: 'token', csbUsername: 'tester' })[name], logout: vi.fn() },
}));

test('opens with the keyboard, and closes with Escape or once the focus leaves it', async () => {
  const user = userEvent.setup();
  render(
    <>
      <UserDropdown />
      <button>After</button>
    </>,
  );
  const button = screen.getByRole('button', { name: 'Account of tester' });
  expect(button).toHaveAttribute('aria-expanded', 'false');

  await user.tab();
  await user.keyboard('{Enter}');
  expect(button).toHaveAttribute('aria-expanded', 'true');

  await user.tab();
  expect(screen.getByRole('link', { name: 'Submit Combo' })).toHaveFocus();
  await user.keyboard('{Escape}');
  expect(button).toHaveAttribute('aria-expanded', 'false');
  expect(button).toHaveFocus();

  await user.keyboard('{Enter}');
  await user.click(screen.getByRole('button', { name: 'After' }));
  expect(button).toHaveAttribute('aria-expanded', 'false');
});
