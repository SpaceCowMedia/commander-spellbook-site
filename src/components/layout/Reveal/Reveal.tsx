import React, { Children, isValidElement } from 'react';
import Lingering from 'components/layout/Lingering/Lingering';
import useLingering from 'lib/react/useLingering';

interface Props {
  /* Elements that come and go: one behind a condition, or a list of them by key. */
  children: React.ReactNode;
  /* They sit in a line of text and open sideways. */
  inline?: boolean;
  /* They lie over other things and only fade, taking no room to open. */
  fade?: boolean;
  /* What the box around each child is, when a div or a span won't do. */
  as?: 'li';
  /* Of the box around each child. */
  className?: string;
}

/* Opens what appears and closes what disappears, and moves what follows along, instead of making them jump. */
const Reveal: React.FC<Props> = ({ children, inline, fade, as, className }) => {
  const [entries, settle] = useLingering(
    Children.toArray(children)
      .filter((child) => isValidElement(child))
      .map((child) => ({ key: String(child.key), node: child })),
  );

  return entries.map(({ key, node, state }) => (
    <Lingering
      key={key}
      state={state}
      onSettled={() => settle(key)}
      inline={inline}
      fade={fade}
      as={as}
      className={className}
    >
      {node}
    </Lingering>
  ));
};

export default Reveal;
