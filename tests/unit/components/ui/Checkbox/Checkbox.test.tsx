import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { expect, test } from 'vitest';
import Checkbox from 'components/ui/Checkbox/Checkbox';

const Field = () => {
  const [checked, setChecked] = useState(false);
  return (
    <label>
      <Checkbox checked={checked} onChange={setChecked} /> Spoiler
    </label>
  );
};

test('stays a native checkbox, toggled by its label and by the keyboard', async () => {
  const user = userEvent.setup();
  render(<Field />);
  const checkbox = screen.getByRole('checkbox', { name: 'Spoiler' });
  await user.click(screen.getByText('Spoiler'));
  expect(checkbox).toBeChecked();
  checkbox.focus();
  await user.keyboard(' ');
  expect(checkbox).not.toBeChecked();
});
