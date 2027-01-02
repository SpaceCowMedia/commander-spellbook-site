import styles from './loadingLabel.module.scss';
import React from 'react';
import Loader from 'components/ui/Loader/Loader';
import Reveal from 'components/layout/Reveal/Reveal';
import Swap from 'components/layout/Swap/Swap';
import classNames from 'lib/react/classNames';

interface Props {
  loading: boolean;
  children: string;
}

/* The label of a button that loads: a spinner fades in over it, and the button keeps its size. */
const LoadingLabel: React.FC<Props> = ({ loading, children }) => (
  <span className={classNames(styles.label, loading && styles.loading)}>
    <Swap inline id={children} className={styles.text}>
      {children}
    </Swap>
    <Reveal inline fade className={styles.spinner}>
      {loading && <Loader />}
    </Reveal>
  </span>
);

export default LoadingLabel;
