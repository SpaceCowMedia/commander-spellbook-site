import { act, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import Swap from 'components/layout/Swap/Swap';

const label = (id: string, text = id) => (
  <Swap id={id} inline>
    {text}
  </Swap>
);

describe('Swap', () => {
  afterEach(() => {
    Reflect.deleteProperty(Element.prototype, 'getAnimations');
  });

  it('shows one thing at a time without animations', () => {
    const { container, rerender } = render(label('Vote'));
    rerender(label('Vote again'));
    expect(container).toHaveTextContent(/^Vote again$/);
  });

  it('updates in place while the id stays the same', () => {
    const { container, rerender } = render(label('count', '1 card'));
    const box = container.querySelector('span span');
    rerender(label('count', '2 cards'));
    expect(container).toHaveTextContent(/^2 cards$/);
    expect(container.querySelector('span span')).toBe(box);
  });

  it('hides the old one from users as soon as the new one comes in', async () => {
    let finish = () => {};
    const finished = new Promise<void>((resolve) => (finish = resolve));
    Element.prototype.getAnimations = vi.fn(() => [{ finished } as unknown as Animation]);
    const { container, rerender } = render(label('Vote'));
    rerender(label('Vote again'));
    expect(screen.getByText('Vote').closest('[inert]')).toBeInTheDocument();
    expect(screen.getByText('Vote again').closest('[inert]')).toBeNull();
    await act(async () => finish());
    expect(container).toHaveTextContent(/^Vote again$/);
  });

  it('keeps the ones that leave until they have closed along with the latest one', async () => {
    let finish = () => {};
    const animate = () => {
      const finished = new Promise<void>((resolve) => (finish = resolve));
      Element.prototype.getAnimations = vi.fn(() => [{ finished } as unknown as Animation]);
    };
    animate();
    const { container, rerender } = render(label('one'));
    rerender(label('two'));
    const finishFirst = finish;
    animate();
    rerender(label('three'));
    await act(async () => finishFirst());
    expect(container.querySelectorAll('[inert]')).toHaveLength(2);
    await act(async () => finish());
    expect(container).toHaveTextContent(/^three$/);
  });

  it('gives the ids of the old one up to the new one, and back if it returns', () => {
    Element.prototype.getAnimations = vi.fn(() => [{ finished: new Promise(() => {}) } as unknown as Animation]);
    const field = (id: string) => (
      <Swap id={id}>
        <input id="field" defaultValue={id} />
      </Swap>
    );
    const { container, rerender } = render(field('first'));
    const fields = () => [...container.querySelectorAll('#field')].map((input) => (input as HTMLInputElement).value);
    rerender(field('second'));
    expect(container.querySelectorAll('input')).toHaveLength(2);
    expect(fields()).toEqual(['second']);
    rerender(field('first'));
    expect(fields()).toEqual(['first']);
  });
});
