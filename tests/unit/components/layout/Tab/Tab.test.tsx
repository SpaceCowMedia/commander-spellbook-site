import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, test } from 'vitest';
import Tab from 'components/layout/Tab/Tab';

test('goes from one tab to the other with the arrow keys', async () => {
  const user = userEvent.setup();
  render(
    <Tab
      label="Your deck"
      tabs={[
        { title: 'Combos', content: 'The combos' },
        { title: 'Brackets', content: 'The brackets' },
      ]}
    />,
  );
  await user.tab();
  expect(screen.getByRole('tab', { name: 'Combos', selected: true })).toHaveFocus();

  await user.keyboard('{ArrowRight}');
  expect(screen.getByRole('tab', { name: 'Brackets', selected: true })).toHaveFocus();
  expect(screen.getByRole('tabpanel', { name: 'Brackets' })).toHaveTextContent('The brackets');

  await user.keyboard('{ArrowRight}');
  expect(screen.getByRole('tab', { name: 'Combos', selected: true })).toHaveFocus();
});
