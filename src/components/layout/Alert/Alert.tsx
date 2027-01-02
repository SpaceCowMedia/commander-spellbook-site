import React from 'react';
import Icon, { SpellbookIcon } from 'components/ui/Icon/Icon';
import styles from './alert.module.scss';

interface Props {
  type: 'error' | 'warning' | 'info' | 'success' | 'important';
  icon: SpellbookIcon;
  children: React.ReactNode;
  title?: string;
  /* Read out as it appears, for one that answers what was just done. */
  announced?: boolean;
}

const Alert = ({ type, icon, children, title, announced }: Props) => {
  return (
    <div
      className={`border-l-4 pl-4 py-1 mb-2 ${styles[type]} ${styles.border}`}
      role={announced ? 'alert' : 'note'}
      aria-label={title}
    >
      <p className={`${styles[type]} ${styles.text}`}>
        <Icon name={icon} /> {title}
      </p>
      <div className="ms-3">{children}</div>
    </div>
  );
};

export default Alert;
