import React, { useEffect, useRef, useState } from 'react';
import Reveal from 'components/layout/Reveal/Reveal';
import Swap from 'components/layout/Swap/Swap';
import Icon from 'components/ui/Icon/Icon';
import NumberField from 'components/ui/NumberField/NumberField';
import ToneBadge from 'components/ui/ToneBadge/ToneBadge';
import { TONES } from 'components/ui/tones/tones';
import type { NumberInput, Outcome } from 'lib/combo/widgets/shared/calculator';
import classNames from 'lib/react/classNames';
import useRowKeys from 'lib/react/useRowKeys';
import styles from './opponentList.module.scss';

export const MAX_OPPONENTS = 7;

type Row = Record<string, number>;

interface Props {
  fields: NumberInput[];
  rows: Row[];
  /* what happens to each opponent, in the same order */
  outcomes?: Outcome[];
  onChange: (rows: Row[]) => void;
}

/* After adding an opponent, focus goes to its first field; after removing one, to the next remove
   button, or to the add button when there is none. */
type Focus = { after: 'add' } | { after: 'remove'; index: number };

const OpponentList: React.FC<Props> = ({ fields, rows, outcomes, onChange }) => {
  const { keys, add, remove } = useRowKeys(rows.length);
  const listRef = useRef<HTMLElement>(null);
  /* The cards after the one removed move up all at once, so another list takes the place of the last. */
  const [removals, setRemovals] = useState(0);
  const addRef = useRef<HTMLButtonElement>(null);
  const [focus, setFocus] = useState<Focus>();

  useEffect(() => {
    const list = listRef.current;
    if (!focus || !list) {
      return;
    }
    if (focus.after === 'add') {
      list.querySelector<HTMLInputElement>('li:last-child input')?.focus();
    } else {
      const removes = list.querySelectorAll<HTMLButtonElement>(':not([inert] *)[data-remove]');
      (removes[focus.index] ?? addRef.current)?.focus();
    }
    setFocus(undefined);
  }, [focus]);

  const addOpponent = () => {
    add();
    onChange([...rows, { ...rows[rows.length - 1] }]);
    setFocus({ after: 'add' });
  };
  const removeOpponent = (index: number) => {
    remove(index);
    setRemovals((count) => count + 1);
    onChange(rows.filter((_, i) => i !== index));
    setFocus({ after: 'remove', index });
  };
  const update = (index: number, key: string, value: number) =>
    onChange(rows.map((row, i) => (i === index ? { ...row, [key]: value } : row)));

  return (
    <section ref={listRef} className={styles.opponents} aria-label="Opponents">
      <Swap id={removals} className={styles.lists}>
        <ul className={styles.list}>
          <Reveal as="li">
            {rows.map((row, index) => {
              const outcome = outcomes?.[index];
              const tone = outcome && outcome.tone !== 'neutral' ? TONES[outcome.tone].className : undefined;
              return (
                <div key={keys[index]} className={classNames(styles.card, tone && styles.judged, tone)}>
                  <fieldset className={styles.fieldset}>
                    <legend className={styles.name}>Opponent {index + 1}</legend>
                    <div className={styles.fields}>
                      {fields.map((field) => (
                        <NumberField
                          key={field.key}
                          label={field.label}
                          hint={field.hint}
                          value={row[field.key]}
                          min={field.min}
                          max={field.max}
                          onChange={(value) => update(index, field.key, value)}
                          compact
                        />
                      ))}
                    </div>
                    <Swap id={outcome && `${outcome.tone} ${outcome.text}`}>
                      {outcome && (
                        <p className={styles.outcome}>
                          <ToneBadge tone={outcome.tone} text={outcome.text} />
                        </p>
                      )}
                    </Swap>
                    {/* after the fields, so the keyboard reaches them first, though it shows in the corner */}
                    <Reveal fade className={styles.corner}>
                      {rows.length > 1 && (
                        <button
                          type="button"
                          data-remove
                          className={styles.remove}
                          aria-label={`Remove opponent ${index + 1}`}
                          onClick={() => removeOpponent(index)}
                        >
                          <Icon name="cross" />
                        </button>
                      )}
                    </Reveal>
                  </fieldset>
                </div>
              );
            })}
          </Reveal>
        </ul>
      </Swap>
      <Reveal>
        {rows.length < MAX_OPPONENTS && (
          <button ref={addRef} type="button" className={styles.add} onClick={addOpponent}>
            <span aria-hidden="true">
              <Icon name="plus" />
            </span>
            Add an opponent
          </button>
        )}
      </Reveal>
    </section>
  );
};

export default OpponentList;
