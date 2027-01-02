import React, { ChangeEvent, useEffect, useState } from 'react';
import styles from './styledSelect.module.scss';
import Swap from 'components/layout/Swap/Swap';

export interface Option {
  value: string;
  label: string;
}

interface Props {
  selectBackgroundClassName?: string;
  selectTextClassName?: string;
  label: string;
  id: string;
  value?: string;
  options: readonly Option[];
  onChange?: (_value: string) => void;
  disabled?: boolean;
}

const StyledSelect: React.FC<Props> = ({
  label,
  id,
  value,
  options,
  selectBackgroundClassName = 'border border-dark',
  selectTextClassName = styles.selectOption,
  onChange,
  disabled,
}) => {
  const [localValue, setLocalValue] = useState(value);

  const handleChange = (event: ChangeEvent<HTMLSelectElement>) => {
    setLocalValue(event.target.value);
    if (onChange) {
      onChange(event.target.value);
    }
  };

  useEffect(() => {
    setLocalValue(value);
  }, [value]);

  const selectedIndex = Math.max(
    0,
    options.findIndex((option) => option.value === localValue),
  );

  return (
    <div className={`rounded-sm ${selectBackgroundClassName} relative`}>
      <label htmlFor={id} className="sr-only" aria-hidden="true">
        {label}
      </label>
      <select
        disabled={disabled}
        onChange={handleChange}
        id={id}
        value={localValue}
        className={`${styles.operatorSelector} ${selectTextClassName} focus:shadow-outline`}
      >
        {options.map((option, index) => (
          <option key={`${label}-input-${index}-${option.label}`} value={option.value} className={styles.selectOption}>
            {option.label}
          </option>
        ))}
      </select>
      {/* A select can't animate its label, so it shows this reel of them instead, rolled to the selected one. */}
      <div className={styles.reel} style={{ '--selected': selectedIndex } as React.CSSProperties} aria-hidden="true">
        {options.map((option, index) => (
          <span key={`${option.value}-${index}`} className={index === selectedIndex ? styles.selected : undefined}>
            <Swap inline id={option.label}>
              {option.label}
            </Swap>
          </span>
        ))}
      </div>
      <div className="absolute inset-y-0 right-0 flex items-center px-2 pointer-events-none" aria-hidden="true">
        <svg className="w-4 h-4 fill-current" viewBox="0 0 20 20">
          <path
            d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z"
            clipRule="evenodd"
            fillRule="evenodd"
          />
        </svg>
      </div>
    </div>
  );
};

export default StyledSelect;
