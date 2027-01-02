import { act, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import Reveal from 'components/layout/Reveal/Reveal';

/* jsdom has no animations, so the exit of what is removed ends when the test says so */
function animate() {
  let finish = () => {};
  const finished = new Promise<void>((resolve) => (finish = resolve));
  Element.prototype.getAnimations = vi.fn(() => [{ finished } as unknown as Animation]);
  return () => act(async () => finish());
}

const rows = (...names: string[]) => (
  <Reveal>
    {names.map((name) => (
      <p key={name}>{name}</p>
    ))}
  </Reveal>
);

const shown = () => screen.queryAllByText(/./).map(({ textContent }) => textContent);

describe('Reveal', () => {
  afterEach(() => {
    Reflect.deleteProperty(Element.prototype, 'getAnimations');
  });

  it('removes a child at once without animations', () => {
    const { rerender } = render(
      <Reveal>
        <p>Error</p>
      </Reveal>,
    );
    rerender(<Reveal>{null}</Reveal>);
    expect(screen.queryByText('Error')).not.toBeInTheDocument();
  });

  it('keeps a removed child in its place, inert, until its exit ends', async () => {
    const finish = animate();
    const { rerender } = render(rows('one', 'two', 'three'));
    rerender(rows('one', 'three', 'four'));
    expect(shown()).toEqual(['one', 'two', 'three', 'four']);
    expect(screen.getByText('two').closest('[inert]')).toBeInTheDocument();
    expect(screen.getByText('three').closest('[inert]')).toBeNull();
    await finish();
    expect(shown()).toEqual(['one', 'three', 'four']);
  });

  it('shows a removed child as it was last', () => {
    animate();
    const { rerender } = render(
      <Reveal>
        <p>Error: 2</p>
      </Reveal>,
    );
    rerender(<Reveal>{null}</Reveal>);
    expect(shown()).toEqual(['Error: 2']);
  });

  it('keeps a child that comes back while it leaves', async () => {
    const finish = animate();
    const { rerender } = render(rows('one', 'two'));
    const two = screen.getByText('two');
    rerender(rows('one'));
    rerender(rows('one', 'two'));
    await finish();
    expect(screen.getByText('two')).toBe(two);
    expect(two.closest('[inert]')).toBeNull();
  });
});
