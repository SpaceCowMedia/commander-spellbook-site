import React, { CSSProperties } from 'react';
import { BracketVerdict, VerdictEnum } from '@space-cow-media/spellbook-client';
import { COMMANDER_BRACKETS } from 'lib/bracket/brackets';
import classNames from 'lib/react/classNames';
import styles from './bracketScale.module.scss';

interface Props {
  verdicts?: BracketVerdict[];
  id?: string;
  className?: string;
}

const VERDICTS = {
  [VerdictEnum.Allowed]: { label: 'allowed', className: styles.allowed },
  [VerdictEnum.JudgementCall]: { label: 'judgement call', className: styles.judgementCall },
  [VerdictEnum.NotAllowed]: { label: 'not allowed', className: styles.notAllowed },
};

const BracketScale: React.FC<Props> = ({ verdicts, id, className }) => {
  const first = COMMANDER_BRACKETS[0];
  const last = COMMANDER_BRACKETS[COMMANDER_BRACKETS.length - 1];
  return (
    <div id={id} className={classNames(styles.scale, className)} aria-hidden="true">
      <div className={styles.bars}>
        {COMMANDER_BRACKETS.map(({ bracket, name, philosophy }, index) => {
          const verdict = verdicts?.find((bracketVerdict) => bracketVerdict.bracket === bracket)?.verdict;
          const shown = verdict && VERDICTS[verdict];
          return (
            <div
              key={bracket}
              className={classNames(styles.bar, shown?.className)}
              style={{ '--step': index } as CSSProperties}
              title={`Bracket ${bracket} · ${name}: ${philosophy}${shown ? ` (${shown.label})` : ''}`}
              data-bracket={bracket}
              data-verdict={verdict}
            >
              {verdict && verdict !== VerdictEnum.NotAllowed && <div className={styles.fill} />}
              <span className={styles.number}>{bracket}</span>
            </div>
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
    </div>
  );
};

export default BracketScale;
