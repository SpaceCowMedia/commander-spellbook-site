import React from 'react';
import StatValue from 'components/combo/ComboWidget/StatValue/StatValue';
import Reveal from 'components/layout/Reveal/Reveal';
import Swap from 'components/layout/Swap/Swap';
import TextWithMagicSymbol from 'components/symbols/TextWithMagicSymbol/TextWithMagicSymbol';
import Icon from 'components/ui/Icon/Icon';
import Meter from 'components/ui/Meter/Meter';
import { TONES } from 'components/ui/tones/tones';
import type { Result } from 'lib/combo/widgets/shared/calculator';
import { capitalize, formatNumber } from 'lib/combo/widgets/shared/format';
import classNames from 'lib/react/classNames';
import styles from './resultSummary.module.scss';

interface Props {
  result: Result;
}

/* The answer, read out again whenever it changes, and how it compares with what you have. */
const ResultSummary: React.FC<Props> = ({ result: { headline, verdict, meter } }) => (
  <div className={styles.summary}>
    <div className={classNames(styles.answer, verdict && styles.judged)} role="status">
      <div className={styles.headline}>
        <div className={styles.label}>
          <Swap id={headline.label}>{headline.label}</Swap>
        </div>
        <Swap id={headline.value}>
          <span
            className={classNames(styles.value, headline.mana && styles.mana)}
            style={{ '--characters': Math.max(3, headline.value.length) } as React.CSSProperties}
          >
            <StatValue stat={headline} />
          </span>
        </Swap>
        <div className={styles.caption}>
          <Swap id={headline.caption}>{headline.caption && <TextWithMagicSymbol text={headline.caption} />}</Swap>
        </div>
      </div>
      <Swap id={verdict && `${verdict.tone} ${verdict.title} ${verdict.detail}`} className={styles.verdicts}>
        {verdict && (
          <div className={classNames(styles.verdict, TONES[verdict.tone].className)}>
            <span className={styles.verdictIcon} aria-hidden="true">
              <Icon name={TONES[verdict.tone].icon} />
            </span>
            <p>
              <span className={styles.verdictTitle}>{verdict.title}</span>
              {verdict.detail && (
                <span className={styles.verdictDetail}>
                  {' '}
                  <TextWithMagicSymbol text={verdict.detail} />
                </span>
              )}
            </p>
          </div>
        )}
      </Swap>
    </div>
    <Reveal>
      {meter && meter.need > 0 && (
        <Meter
          label={capitalize(meter.unit)}
          have={meter.have}
          need={meter.need}
          unit={meter.unit}
          format={formatNumber}
        />
      )}
    </Reveal>
  </div>
);

export default ResultSummary;
