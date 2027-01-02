import pluralize from 'pluralize';
import React, { useId, useState } from 'react';
import styles from './multiSearchInput.module.scss';
import Reveal from 'components/layout/Reveal/Reveal';
import Swap from 'components/layout/Swap/Swap';
import classNames from 'lib/react/classNames';
import useRowKeys from 'lib/react/useRowKeys';
import StyledSelect, { Option } from 'components/ui/StyledSelect/StyledSelect';
import AutocompleteInput, { AutoCompleteOption } from 'components/search/AutocompleteInput/AutocompleteInput';
import Icon, { SpellbookIcon } from 'components/ui/Icon/Icon';

interface OperatorOptionBase {
  operator: string;
  numeric?: boolean;
  negate?: boolean;
  prefix?: string;
}

export type OperatorOption = {
  label: string;
  placeholder?: string;
} & OperatorOptionBase;

export type InputData = {
  value: string;
  error?: string;
} & OperatorOptionBase;

type MultiSearchInputValue = readonly InputData[];

interface Props {
  value: MultiSearchInputValue;
  autocompleteOptions?: readonly AutoCompleteOption[];
  cardAutocomplete?: boolean;
  templateAutocomplete?: boolean;
  resultAutocomplete?: boolean;
  selectOptions?: readonly Option[];
  useValueForAutocompleteInput?: boolean;
  acceptsAnyText?: boolean;
  label: string;
  labelIcon?: SpellbookIcon;
  pluralLabel?: string;
  defaultPlaceholder?: string;
  operatorOptions: readonly OperatorOption[];
  onChange?: (_value: MultiSearchInputValue) => void;
}

const MultiSearchInput: React.FC<Props> = ({
  value,
  autocompleteOptions,
  cardAutocomplete,
  templateAutocomplete,
  resultAutocomplete,
  useValueForAutocompleteInput,
  acceptsAnyText,
  label,
  labelIcon,
  pluralLabel,
  defaultPlaceholder,
  operatorOptions,
  onChange,
  selectOptions,
}: Props) => {
  const [inputs, setInputs] = useState<MultiSearchInputValue>(value);
  const { keys, add, remove } = useRowKeys(value.length);

  const labelId = useId();
  const inputLabel = pluralLabel || pluralize(label, value.length);
  const nameOf = (index: number) => (inputs.length > 1 ? `${label} ${index + 1}` : label);

  const addInput = (index: number) => {
    add(index + 1);
    setInputs([...inputs.slice(0, index + 1), { ...operatorOptions[0], value: '' }, ...inputs.slice(index + 1)]);
  };

  const removeInput = (index: number) => {
    const newInputs = [...inputs.slice(0, index), ...inputs.slice(index + 1)];
    remove(index);
    setInputs(newInputs);
    if (onChange) {
      onChange(newInputs);
    }
  };

  const getInputId = (index: number) => `${label.toLowerCase().replace(/\s/g, '-')}-input-${index}`;

  const getSelectId = (index: number) => `${label.toLowerCase().replace(/\s/g, '-')}-select-${index}`;

  const getPlaceHolder = (input: InputData) => {
    const option = operatorOptions.find(
      (option) =>
        option.operator === input.operator &&
        option.numeric === input.numeric &&
        option.negate === input.negate &&
        option.prefix === input.prefix,
    );
    if (option && option.numeric == true && !option.placeholder) {
      return `ex: 2`;
    }
    if (!option || !option.placeholder) {
      return defaultPlaceholder || '';
    }
    return option.placeholder;
  };

  const handleSelectChange = (index: number, value: string) => {
    const newInputs = [...inputs];
    const [operator, numeric, negated, prefix] = value.split('|');
    newInputs[index].operator = operator;
    newInputs[index].numeric = numeric === '' ? undefined : numeric === 'true';
    newInputs[index].negate = negated === '' ? undefined : negated === 'true';
    newInputs[index].prefix = prefix;
    setInputs(newInputs);
    if (onChange) {
      onChange(newInputs);
    }
  };
  const handleInputChange = (index: number, value: string) => {
    const newInputs = [...inputs];
    newInputs[index].value = value;
    setInputs(newInputs);
    if (onChange) {
      onChange(newInputs);
    }
  };

  return (
    <div className="mb-2" role="group" aria-labelledby={labelId}>
      <div id={labelId} className={styles.inputLabel}>
        {labelIcon && <Icon name={labelIcon} />}{' '}
        <Swap inline id={inputLabel}>
          {inputLabel}
        </Swap>
      </div>
      <Reveal>
        {inputs.map((input, index) => (
          <div key={keys[index]} className={`mt-2 input-wrapper-${index}`}>
            <div className={classNames(styles.field, input.error && styles.invalid)}>
              <StyledSelect
                label={`Modifier for ${nameOf(index)}`}
                disabled={operatorOptions.length === 1}
                onChange={(value) => handleSelectChange(index, value)}
                id={getSelectId(index)}
                options={operatorOptions.map((option) => ({
                  value:
                    option.operator +
                    '|' +
                    (option.numeric ?? '') +
                    '|' +
                    (option.negate ?? '') +
                    '|' +
                    (option.prefix ?? ''),
                  label: option.label,
                }))}
                className={styles.modifier}
              />
              <div className="w-full grow flex flex-col sm:flex-row">
                {!selectOptions && (
                  <AutocompleteInput
                    value={input.value}
                    onChange={(value) => handleInputChange(index, value)}
                    label={nameOf(index)}
                    autocompleteOptions={autocompleteOptions}
                    cardAutocomplete={cardAutocomplete}
                    templateAutocomplete={templateAutocomplete}
                    resultAutocomplete={resultAutocomplete}
                    inputId={getInputId(index)}
                    placeholder={getPlaceHolder(input)}
                    hasError={!!input.error}
                    useValueForInput={useValueForAutocompleteInput}
                    acceptsAnyText={acceptsAnyText}
                  />
                )}
                {selectOptions && (
                  <StyledSelect
                    label={nameOf(index)}
                    id={getInputId(index) + '-value'}
                    options={selectOptions}
                    onChange={(value) => handleInputChange(index, value)}
                    className={styles.value}
                  />
                )}
                <div className={styles.inputButtons}>
                  <Reveal inline className="grow">
                    {inputs.length > 1 && (
                      <button
                        type="button"
                        className={`minus-button minus-button-${index} ${styles.inputButton}`}
                        onClick={() => removeInput(index)}
                      >
                        <span aria-hidden="true">–</span>
                        <span className="sr-only">
                          Remove {input.value} search query for {label}
                        </span>
                      </button>
                    )}
                  </Reveal>
                  <button
                    type="button"
                    className={`plus-button plus-button-${index} ${styles.inputButton}`}
                    onClick={() => addInput(index)}
                  >
                    <span aria-hidden="true">+</span>
                    <span className="sr-only">Add another search query for {label}</span>
                  </button>
                </div>
              </div>
            </div>
            <Swap id={input.error}>
              {input.error && (
                <div className={`input-error text-danger dark:text-secondary w-full py-2 px-4 text-center`}>
                  {input.error}
                </div>
              )}
            </Swap>
          </div>
        ))}
      </Reveal>
    </div>
  );
};

export default MultiSearchInput;
