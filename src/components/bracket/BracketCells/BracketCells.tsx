import React, { CSSProperties } from 'react';
import { VerdictEnum } from '@space-cow-media/spellbook-client';
import { COMMANDER_BRACKETS, ReasonBrackets, reasonVerdict } from 'lib/bracket/brackets';
import classNames from 'lib/react/classNames';
import styles from './bracketCells.module.scss';

const VERDICT_CLASSES = {
  [VerdictEnum.Allowed]: styles.allowed,
  [VerdictEnum.JudgementCall]: styles.judgementCall,
  [VerdictEnum.NotAllowed]: styles.notAllowed,
};

interface Props {
  reason: ReasonBrackets;
  className?: string;
}

/* The bracket scale in one line. The same must be told in words beside it. */
const BracketCells: React.FC<Props> = ({ reason, className }) => (
  <div className={classNames(styles.cells, className)} aria-hidden="true">
    {COMMANDER_BRACKETS.map(({ bracket }, index) => (
      <span
        key={bracket}
        className={classNames(styles.cell, VERDICT_CLASSES[reasonVerdict(reason, bracket)])}
        style={{ '--step': index } as CSSProperties}
      >
        {bracket}
      </span>
    ))}
  </div>
);

export default BracketCells;
