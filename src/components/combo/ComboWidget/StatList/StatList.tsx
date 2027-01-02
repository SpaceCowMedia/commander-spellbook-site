import React from 'react';
import StatValue from 'components/combo/ComboWidget/StatValue/StatValue';
import Swap from 'components/layout/Swap/Swap';
import TextWithMagicSymbol from 'components/symbols/TextWithMagicSymbol/TextWithMagicSymbol';
import type { Stat } from 'lib/combo/widgets/shared/calculator';
import styles from './statList.module.scss';

interface Props {
  stats: Stat[];
}

const StatList: React.FC<Props> = ({ stats }) => (
  <Swap id={stats.map(({ label }) => label).join()}>
    <dl className={styles.stats}>
      {stats.map((stat) => (
        <div key={stat.label} className={styles.stat}>
          <dt className={styles.label}>{stat.label}</dt>
          <dd className={styles.value}>
            <Swap id={stat.value}>
              <StatValue stat={stat} />
            </Swap>
          </dd>
          <dd className={styles.caption}>
            <Swap id={stat.caption}>{stat.caption && <TextWithMagicSymbol text={stat.caption} />}</Swap>
          </dd>
        </div>
      ))}
    </dl>
  </Swap>
);

export default StatList;
