import styles from './lingering.module.scss';
import React, { useLayoutEffect, useRef } from 'react';
import classNames from 'lib/react/classNames';
import { LingeringEntry } from 'lib/react/useLingering';
import useSettled from 'lib/react/useSettled';

interface Props {
  state: LingeringEntry['state'];
  onSettled: () => void;
  inline?: boolean;
  /* It fades where it is, without opening. */
  fade?: boolean;
  /* It crosses the full width without fading, for its parent to clip. */
  slide?: 'forward' | 'back';
  /* Another one takes its place, or gives it back. */
  beside?: boolean;
  displaced?: boolean;
  order?: number;
  /* Those that leave start closing again with every round, for their sizes to keep adding up with the one that comes. */
  round?: number;
  as?: 'li';
  className?: string;
  children: React.ReactNode;
}

/* What Reveal and Swap wrap each of their children in: it opens to the size of its content and closes again. */
const Lingering: React.FC<Props> = ({
  state,
  onSettled,
  inline,
  fade,
  slide,
  beside,
  displaced,
  order,
  round = 0,
  as,
  className,
  children,
}) => {
  const ref = useRef<HTMLDivElement>(null);
  const Content = inline ? 'span' : 'div';
  // Any of them, typed as one for the sake of the ref.
  const Tag = (as ?? Content) as 'div';

  // What is leaving gives up its ids to what takes its place, except the ones a drawing refers to in itself.
  useLayoutEffect(() => {
    if (state !== 'leaving') {
      return;
    }
    const owners = [...ref.current!.querySelectorAll('[id]:not(svg *)')].map((element) => ({
      element,
      id: element.id,
    }));
    owners.forEach(({ element }) => element.removeAttribute('id'));
    return () => owners.forEach(({ element, id }) => element.setAttribute('id', id));
  }, [state]);

  useSettled(ref, state !== 'present' && `${state} ${round}`, onSettled);

  return (
    <Tag
      ref={ref}
      inert={state === 'leaving'}
      style={{ order }}
      className={classNames(
        fade ? styles.fade : inline ? styles.inline : styles.block,
        state !== 'present' && styles.moving,
        state === 'entering' && styles.entering,
        state === 'leaving' && styles.leaving,
        beside && styles.beside,
        beside && displaced && styles.displaced,
        round % 2 === 1 && styles.oddRound,
        slide && styles.sliding,
        slide === 'back' && styles.back,
        className,
      )}
    >
      {fade ? children : <Content className={styles.content}>{children}</Content>}
    </Tag>
  );
};

export default Lingering;
