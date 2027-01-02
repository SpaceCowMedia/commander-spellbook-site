import { RefObject, useLayoutEffect } from 'react';

/* Calls back once the element has finished the CSS transitions it starts when it begins to move, at once without any. */
export default function useSettled(ref: RefObject<Element | null>, moving: string | false, onSettled: () => void) {
  useLayoutEffect(() => {
    if (!moving) {
      return;
    }
    const transitions = ref.current?.getAnimations?.() ?? [];
    if (transitions.length === 0) {
      onSettled();
      return;
    }
    let outdated = false;
    Promise.allSettled(transitions.map(({ finished }) => finished)).then(() => {
      if (!outdated) {
        onSettled();
      }
    });
    return () => {
      outdated = true;
    };
  }, [moving]);
}
