import { ReactNode, useInsertionEffect, useReducer, useRef } from 'react';

export interface LingeringChild {
  key: string;
  node: ReactNode;
}

export interface LingeringEntry extends LingeringChild {
  state: 'entering' | 'present' | 'leaving';
  /* It left from its place rather than halfway into it, even if it is coming back since. */
  displaced?: boolean;
  /* When it came, compared to the others. */
  turn: number;
}

function merge(
  previous: readonly LingeringEntry[] | undefined,
  children: readonly LingeringChild[],
): readonly LingeringEntry[] {
  const before = new Map(previous?.map((entry) => [entry.key, entry]));
  const nextTurn = 1 + Math.max(0, ...(previous ?? []).map(({ turn }) => turn));
  const entries: LingeringEntry[] = children.map((child) => {
    const entry = before.get(child.key);
    const state = entry?.state ?? (previous ? 'entering' : 'present');
    return {
      ...child,
      state: state === 'leaving' ? 'entering' : state,
      displaced: entry?.displaced,
      turn: entry?.turn ?? nextTurn,
    };
  });
  // What was removed stays behind the neighbour it used to follow.
  previous?.forEach((entry, index) => {
    if (!children.some(({ key }) => key === entry.key)) {
      const neighbour = entries.findIndex(({ key }) => key === previous[index - 1]?.key);
      entries.splice(neighbour + 1, 0, {
        ...entry,
        state: 'leaving',
        displaced: entry.state === 'present' || entry.displaced,
      });
    }
  });
  return entries;
}

/*
 * The children along with the ones removed since, as they last were, so that both can move: the ones there from the
 * start are present, later ones enter, and removed ones leave, until each is reported settled.
 */
export default function useLingering(
  children: readonly LingeringChild[],
): [readonly LingeringEntry[], (key: string) => void] {
  const committed = useRef<readonly LingeringEntry[]>(undefined);
  const [, rerender] = useReducer((count: number) => count + 1, 0);
  const entries = merge(committed.current, children);

  // Before the layout effects of the children, which may settle at once.
  useInsertionEffect(() => {
    committed.current = entries;
  });

  const settle = (settled: string) => {
    committed.current = committed.current
      ?.filter(({ key, state }) => key !== settled || state !== 'leaving')
      .map((entry) => (entry.key === settled ? { ...entry, state: 'present', displaced: false } : entry));
    rerender();
  };

  return [entries, settle];
}
