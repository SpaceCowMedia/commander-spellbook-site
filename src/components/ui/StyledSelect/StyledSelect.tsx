import React, { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import Reveal from 'components/layout/Reveal/Reveal';
import Swap from 'components/layout/Swap/Swap';
import classNames from 'lib/react/classNames';
import styles from './styledSelect.module.scss';

const LIST_HEIGHT_PX = 300;
const TYPING_MS = 500;
const OPENING_KEYS = ['Enter', ' ', 'F4', 'ArrowDown', 'ArrowUp'];

export interface Option {
  value: string;
  label: string;
}

interface Props {
  /* Takes the place of its frame, for one that is a part of a bigger field. */
  className?: string;
  label: string;
  id: string;
  value?: string;
  options: readonly Option[];
  onChange?: (_value: string) => void;
  disabled?: boolean;
}

/*
 * A native select that unfolds a list of our own, as browsers open theirs at once. Touch screens keep theirs, which is
 * made for fingers.
 */
const StyledSelect: React.FC<Props> = ({
  label,
  id,
  value,
  options,
  className = styles.framed,
  onChange,
  disabled,
}) => {
  const [localValue, setLocalValue] = useState(value);

  // The option pointed at, while the list is open.
  const [active, setActive] = useState<number>();
  const [above, setAbove] = useState(false);
  const selectRef = useRef<HTMLSelectElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const touched = useRef(false);
  const typed = useRef({ text: '', at: -TYPING_MS });
  const listId = useId();
  const open = active !== undefined;

  const handleChange = (newValue: string) => {
    if (newValue !== localValue) {
      setLocalValue(newValue);
      onChange?.(newValue);
    }
  };

  useEffect(() => {
    setLocalValue(value);
  }, [value]);

  const selectedIndex = Math.max(
    0,
    options.findIndex((option) => option.value === localValue),
  );

  const unfold = () => {
    const { top, bottom } = selectRef.current!.getBoundingClientRect();
    const below = window.innerHeight - bottom;
    setAbove(below < LIST_HEIGHT_PX && top > below);
    setActive(selectedIndex);
  };

  const fold = () => {
    setActive(undefined);
    selectRef.current?.focus({ preventScroll: true });
  };

  const choose = (index: number) => {
    fold();
    handleChange(options[index].value);
  };

  const pointAt = (index: number) => {
    setActive(index);
    listRef.current?.children[index].scrollIntoView({ block: 'nearest' });
  };

  // The list takes the focus, for screen readers to read the options.
  useLayoutEffect(() => {
    const list = listRef.current;
    if (!open || !list) {
      return;
    }
    list.focus({ preventScroll: true });
    // Centered in the height that the list is about to have, as it is still folded.
    const { offsetTop, offsetHeight } = list.children[selectedIndex] as HTMLElement;
    const height = Math.min(list.scrollHeight, parseFloat(getComputedStyle(list).maxHeight));
    list.scrollTo({ top: offsetTop - (height - offsetHeight) / 2, behavior: 'instant' });
  }, [open]);

  const findTyped = (text: string, from: number) => {
    const start = text.length === 1 ? from + 1 : from;
    return [...options.keys()]
      .map((index) => (start + index) % options.length)
      .find((index) => options[index].label.toLowerCase().startsWith(text));
  };

  const handleSelectKeyDown = (event: React.KeyboardEvent) => {
    if (OPENING_KEYS.includes(event.key)) {
      event.preventDefault();
      unfold();
    }
  };

  const handleListKeyDown = (event: React.KeyboardEvent, current: number) => {
    const last = options.length - 1;
    const isTyping = event.timeStamp - typed.current.at < TYPING_MS;
    const destination = {
      ArrowDown: Math.min(current + 1, last),
      ArrowUp: Math.max(current - 1, 0),
      Home: 0,
      End: last,
    }[event.key];
    if (event.key === 'Tab') {
      // On to the next field, from the select rather than from the list.
      choose(current);
      return;
    }
    if (destination !== undefined) {
      pointAt(destination);
    } else if (event.key === 'Enter' || (event.key === ' ' && !isTyping)) {
      choose(current);
    } else if (event.key === 'Escape') {
      fold();
    } else if (event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
      const text = (isTyping ? typed.current.text : '') + event.key.toLowerCase();
      typed.current = { text, at: event.timeStamp };
      pointAt(findTyped(text, current) ?? current);
    } else {
      return;
    }
    event.preventDefault();
  };

  return (
    <div className={classNames(styles.select, className)} data-popup={open ? (above ? 'above' : 'below') : undefined}>
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <select
        ref={selectRef}
        disabled={disabled}
        onChange={(event) => {
          setActive(undefined);
          handleChange(event.target.value);
        }}
        onPointerDown={(event) => {
          touched.current = event.pointerType === 'touch';
        }}
        onMouseDown={(event) => {
          if (disabled || touched.current || event.button !== 0) {
            return;
          }
          event.preventDefault();
          if (open) {
            fold();
          } else {
            unfold();
          }
        }}
        onKeyDown={handleSelectKeyDown}
        id={id}
        value={localValue}
        className={styles.operatorSelector}
      >
        {options.map((option, index) => (
          <option key={`${label}-input-${index}-${option.label}`} value={option.value}>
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
      <Reveal className={classNames(styles.popup, above && styles.above)}>
        {open && (
          <div className={styles.list}>
            <ul
              ref={listRef}
              role="listbox"
              tabIndex={-1}
              aria-label={label}
              aria-activedescendant={`${listId}${active}`}
              onKeyDown={(event) => handleListKeyDown(event, active)}
              onBlur={() => setActive(undefined)}
            >
              {options.map((option, index) => (
                <li
                  key={`${option.value}-${index}`}
                  id={`${listId}${index}`}
                  role="option"
                  aria-selected={index === selectedIndex}
                  className={classNames(
                    styles.option,
                    index === selectedIndex && styles.chosen,
                    index === active && styles.active,
                  )}
                  onMouseMove={() => setActive(index)}
                  onClick={() => choose(index)}
                >
                  {option.label}
                </li>
              ))}
            </ul>
          </div>
        )}
      </Reveal>
    </div>
  );
};

export default StyledSelect;
