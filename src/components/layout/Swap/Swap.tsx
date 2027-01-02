import styles from './swap.module.scss';
import React from 'react';
import Lingering from 'components/layout/Lingering/Lingering';
import classNames from 'lib/react/classNames';
import useLingering from 'lib/react/useLingering';

interface Props {
  /* What is shown now: the children crossfade when it changes, and update in place while it doesn't. */
  id: string | number | undefined;
  children: React.ReactNode;
  /* A short label in a line of text or a button, whose width changes with it. */
  inline?: boolean;
  /* They slide past, each the full width, instead of crossfading: forward, the next one comes from the right. */
  slide?: 'forward' | 'back';
  className?: string;
}

/* Shows one thing at a time and crossfades to the next, gliding from the size of one to the size of the other. */
const Swap: React.FC<Props> = ({ id, children, inline, slide, className }) => {
  const key = String(id);
  const empty = children === undefined || children === null || typeof children === 'boolean' || children === '';
  const [entries, settle] = useLingering(empty ? [] : [{ key, node: children }]);
  const moving = entries.some(({ state }) => state !== 'present');
  const round = Math.max(0, ...entries.map(({ turn }) => turn));
  const Tag = inline ? 'span' : 'div';

  return (
    <Tag
      className={classNames(
        inline ? styles.inline : styles.block,
        moving && styles.moving,
        slide && styles.sliding,
        className,
      )}
    >
      {entries.map((entry) => (
        <Lingering
          key={entry.key}
          state={entry.state}
          onSettled={() => settle(entry.key)}
          inline={inline}
          slide={slide}
          beside={entries.length > 1}
          displaced={entry.displaced}
          order={-entry.turn}
          round={round}
        >
          <Tag>{entry.node}</Tag>
        </Lingering>
      ))}
    </Tag>
  );
};

export default Swap;
