import styles from './checkbox.module.scss';
import React from 'react';
import Icon from 'components/ui/Icon/Icon';

interface Props {
  checked: boolean;
  onChange: (checked: boolean) => void;
  id?: string;
}

/* The browser's own can't fade its tick. */
const Checkbox: React.FC<Props> = ({ checked, onChange, id }) => (
  <span className={styles.checkbox}>
    <input type="checkbox" id={id} checked={checked} onChange={(event) => onChange(event.target.checked)} />
    <Icon name="check" />
  </span>
);

export default Checkbox;
