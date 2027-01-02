import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, test, vi } from 'vitest';
import LoadMoreButton from 'components/ui/LoadMoreButton/LoadMoreButton';

test('stays in place, focused and labelled while it loads, ignoring clicks', async () => {
  const user = userEvent.setup();
  const onClick = vi.fn();
  const button = (loading: boolean) => (
    <LoadMoreButton available loading={loading} onClick={onClick}>
      Load More
    </LoadMoreButton>
  );
  const { rerender } = render(button(false));
  const shown = screen.getByRole('button', { name: 'Load More' });
  await user.click(shown);
  expect(onClick).toHaveBeenCalledTimes(1);

  rerender(button(true));
  expect(screen.getByRole('button', { name: /Load More/ })).toBe(shown);
  expect(shown).toHaveFocus();
  expect(shown).toHaveAttribute('aria-busy', 'true');
  expect(shown).toHaveAttribute('aria-disabled', 'true');
  await user.click(shown);
  expect(onClick).toHaveBeenCalledTimes(1);
});

test('goes once there is nothing left to load', () => {
  const button = (available: boolean) => (
    <LoadMoreButton available={available} loading={false} onClick={() => {}}>
      Load More
    </LoadMoreButton>
  );
  const { rerender } = render(button(true));
  rerender(button(false));
  expect(screen.queryByRole('button')).not.toBeInTheDocument();
});
