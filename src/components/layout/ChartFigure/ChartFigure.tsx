import React from 'react';
import Swap from 'components/layout/Swap/Swap';
import styles from './chartFigure.module.scss';

interface Props {
  title: string;
  xLabel: string;
  /* a group of controls rather than a picture, when the plot has something to pick */
  pickable?: boolean;
  /* the plot */
  children: React.ReactNode;
}

/* What every chart has around its plot: a title, and what its steps along the bottom measure. */
const ChartFigure: React.FC<Props> = ({ title, xLabel, pickable, children }) => {
  const Frame = pickable ? 'fieldset' : 'figure';
  const Title = pickable ? 'legend' : 'figcaption';
  return (
    <Frame className={styles.chart}>
      <Title className={styles.title}>
        <Swap id={title}>{title}</Swap>
      </Title>
      {children}
      <div className={styles.axis} aria-hidden="true">
        <Swap id={xLabel}>{xLabel}</Swap>
      </div>
    </Frame>
  );
};

export default ChartFigure;
