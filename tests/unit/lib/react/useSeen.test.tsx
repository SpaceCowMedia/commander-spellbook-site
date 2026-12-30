import React from 'react';
import { act, render } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import useSeen from 'lib/react/useSeen';

let show: (intersectionRatio: number) => void;
const disconnect = vi.fn();

beforeEach(() => {
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      disconnect = disconnect;
      observe = vi.fn();
      constructor(callback: IntersectionObserverCallback) {
        show = (intersectionRatio) =>
          act(() =>
            callback(
              [{ intersectionRatio } as IntersectionObserverEntry],
              this as Partial<IntersectionObserver> as IntersectionObserver,
            ),
          );
      }
    },
  );
});

afterEach(() => {
  vi.unstubAllGlobals();
  disconnect.mockReset();
});

const Probe: React.FC = () => {
  const [ref, seen] = useSeen<HTMLDivElement>();
  return <div ref={ref}>{seen ? 'seen' : 'unseen'}</div>;
};

test('counts an element as seen once half of it has been on screen, and stops watching it', () => {
  const { container } = render(<Probe />);
  expect(container).toHaveTextContent('unseen');

  show(0.2);
  expect(container).toHaveTextContent('unseen');
  expect(disconnect).not.toHaveBeenCalled();

  show(0.5);
  expect(container.textContent).toBe('seen');
  expect(disconnect).toHaveBeenCalledOnce();
});
