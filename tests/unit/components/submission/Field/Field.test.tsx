import React from 'react';
import { render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import Field from 'components/submission/Field/Field';

test('names its control with the label and describes it with its errors', () => {
  const field = (errors?: string[]) => (
    <Field label="Card Name" errors={errors}>
      {(control) => <input {...control} />}
    </Field>
  );
  const { rerender } = render(field());
  const input = screen.getByRole('textbox', { name: 'Card Name' });
  expect(input).toBeValid();

  rerender(field(['This field may not be blank.']));
  expect(input).toBeInvalid();
  expect(input).toHaveAccessibleDescription('This field may not be blank.');
});

test('heads a section of the form when it has an icon', () => {
  render(
    <Field label="Comments" icon="comments">
      {(control) => <textarea {...control} />}
    </Field>,
  );
  expect(screen.getByRole('heading', { level: 2, name: 'Comments' })).toBeInTheDocument();
  expect(screen.getByRole('textbox', { name: 'Comments' })).toBeInTheDocument();
});
