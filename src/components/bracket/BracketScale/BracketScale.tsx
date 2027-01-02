import React, { CSSProperties } from 'react';
import { BracketVerdict, VerdictEnum } from '@space-cow-media/spellbook-client';
import { COMMANDER_BRACKETS } from 'lib/bracket/brackets';
import Reveal from 'components/layout/Reveal/Reveal';
import classNames from 'lib/react/classNames';
import useSeen from 'lib/react/useSeen';
import styles from './bracketScale.module.scss';

interface Props {
  verdicts?: BracketVerdict[];
  id?: string;
  className?: string;
  shown?: number;
  pinned?: number;
  onPreview?: (bracket?: number) => void;
  onPin?: (bracket?: number) => void;
  details?: (bracket: number) => React.ReactNode;
}

const VERDICTS = {
  [VerdictEnum.Allowed]: { label: 'allowed', className: styles.allowed },
  [VerdictEnum.JudgementCall]: { label: 'judgement call', className: styles.judgementCall },
  [VerdictEnum.NotAllowed]: { label: 'not allowed', className: styles.notAllowed },
};

const BracketScale: React.FC<Props> = ({ verdicts, id, className, shown, pinned, onPreview, onPin, details }) => {
  const first = COMMANDER_BRACKETS[0];
  const last = COMMANDER_BRACKETS[COMMANDER_BRACKETS.length - 1];
  const detailsId = (bracket: number) => `${id}-details-${bracket}`;
  const [barsRef, seen] = useSeen<HTMLDivElement>();
  return (
    <div
      id={id}
      role="group"
      aria-label="Commander brackets"
      className={classNames(styles.scale, shown !== undefined && styles.showing, className)}
      onKeyDown={(event) => {
        if (event.key === 'Escape' && pinned !== undefined) {
          onPin?.(undefined);
        }
      }}
    >
      <div ref={barsRef} className={classNames(styles.bars, !seen && styles.unseen)}>
        {COMMANDER_BRACKETS.map(({ bracket, name }, index) => {
          const verdict = verdicts?.find((bracketVerdict) => bracketVerdict.bracket === bracket)?.verdict;
          const known = verdict && VERDICTS[verdict];
          return (
            <button
              type="button"
              key={bracket}
              className={classNames(styles.bar, known?.className, bracket === shown && styles.shown)}
              style={{ '--step': index } as CSSProperties}
              aria-label={`Bracket ${bracket}, ${name}${known ? `: ${known.label}` : ''}`}
              aria-pressed={pinned === bracket}
              aria-describedby={bracket === shown && details ? detailsId(bracket) : undefined}
              disabled={!verdicts}
              data-bracket={bracket}
              data-verdict={verdict}
              onPointerEnter={(event) => event.pointerType === 'mouse' && onPreview?.(bracket)}
              onPointerLeave={(event) => event.pointerType === 'mouse' && onPreview?.(undefined)}
              onFocus={() => onPreview?.(bracket)}
              onBlur={() => onPreview?.(undefined)}
              onClick={() => onPin?.(pinned === bracket ? undefined : bracket)}
            >
              <Reveal inline fade>
                {verdict && verdict !== VerdictEnum.NotAllowed && <span className={styles.fill} />}
              </Reveal>
              <span className={styles.number}>{bracket}</span>
            </button>
          );
        })}
      </div>
      <div className={styles.captions}>
        <span>
          {first.bracket} · {first.name}
        </span>
        <span>
          {last.bracket} · {last.name}
        </span>
      </div>
      {details &&
        COMMANDER_BRACKETS.map(({ bracket }, index) => (
          <div
            key={bracket}
            className={classNames(styles.popover, bracket === shown && styles.open)}
            style={{ '--step': index } as CSSProperties}
          >
            <div id={detailsId(bracket)} className={styles.details}>
              {details(bracket)}
            </div>
            <span className={styles.caret} aria-hidden="true" />
          </div>
        ))}
    </div>
  );
};

export default BracketScale;
