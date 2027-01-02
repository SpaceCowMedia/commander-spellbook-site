import React, { useEffect, useId } from 'react';
import styles from './autocompleteInput.module.scss';
import { useState } from 'react';
import classNames from 'lib/react/classNames';
import filledText from 'lib/react/filledText';
import normalizeStringInput from 'lib/text/normalizeStringInput';
import normalizeQuotes from 'lib/text/normalizeQuotes';
import TextWithMagicSymbol from 'components/symbols/TextWithMagicSymbol/TextWithMagicSymbol';
import Reveal from 'components/layout/Reveal/Reveal';
import Swap from 'components/layout/Swap/Swap';
import Loader from 'components/ui/Loader/Loader';
import CardTooltip from 'components/card/CardTooltip/CardTooltip';
import { apiConfiguration } from 'services/api.service';
import { CardsApi, FeaturesApi, FeaturesListStatusEnum, TemplatesApi } from '@space-cow-media/spellbook-client';
import { getFaceImages } from 'lib/card/faces';
import { useDebounce } from 'use-debounce';
import { formatDuration, rateLimitRetryAfterSeconds } from 'lib/http/httpErrors';

const MAX_NUMBER_OF_MATCHING_RESULTS = 20;
const AUTOCOMPLETE_DELAY = 500;
const RATE_LIMIT_FALLBACK_SECONDS = 30;

export interface AutoCompleteOption {
  value: string;
  label: string;
  alias?: RegExp;
  normalizedValue: string;
  normalizedLabel: string;
  images?: string[];
}

interface Props {
  value: string;
  inputClassName?: string;
  autocompleteOptions?: readonly AutoCompleteOption[];
  cardAutocomplete?: boolean;
  resultAutocomplete?: boolean;
  templateAutocomplete?: boolean;
  inputId: string;
  placeholder?: string;
  /* Read by screen readers only, for an input that has no visible label of its own. */
  label?: string;
  'aria-invalid'?: boolean;
  'aria-describedby'?: string;
  hasError?: boolean;
  useValueForInput?: boolean;
  onChange?: (_value: string) => void;
  onSelect?: (_value: string) => void;
  maxLength?: number;
  acceptsAnyText?: boolean;
}

const AutocompleteInput: React.FC<Props> = ({
  value,
  inputClassName,
  autocompleteOptions,
  cardAutocomplete,
  resultAutocomplete,
  templateAutocomplete,
  inputId,
  label,
  useValueForInput,
  placeholder,
  hasError,
  'aria-invalid': invalid = hasError,
  'aria-describedby': describedBy,
  onChange,
  onSelect,
  maxLength,
  acceptsAnyText,
}) => {
  const [firstRender, setFirstRender] = useState<boolean>(true);
  const resultsRef = React.useRef<HTMLDivElement>(null);
  const inputRef = React.useRef<HTMLInputElement>(null);
  const [localValue, setLocalValue] = useState<string>(value);
  const [fills, setFills] = useState(0);
  const [debouncedLocalValue, debounceControl] = useDebounce(localValue, AUTOCOMPLETE_DELAY);
  const [matchingAutoCompleteOptions, setMatchingAutoCompleteOptions] = useState<AutoCompleteOption[]>([]);
  const listId = useId();
  const [resultsOpen, setResultsOpen] = useState<boolean>(false);
  const lookupId = React.useRef(0);
  const [arrowCounter, setArrowCounter] = useState<number>(-1);
  const [loading, setLoading] = useState<boolean>(false);
  const [rateLimitedUntil, setRateLimitedUntil] = useState<number | null>(null);
  const [rateLimitSecondsLeft, setRateLimitSecondsLeft] = useState<number>(0);
  const [rateLimitVisible, setRateLimitVisible] = useState<boolean>(false);

  const active =
    (autocompleteOptions && autocompleteOptions.length > 0) ||
    cardAutocomplete ||
    resultAutocomplete ||
    templateAutocomplete;
  const inMemory = !active || (!cardAutocomplete && !resultAutocomplete && !templateAutocomplete);

  const showTypedTextOption = !!acceptsAnyText && resultsOpen && localValue.trim() !== '';
  const typedTextIndex = showTypedTextOption ? matchingAutoCompleteOptions.length : -1;
  const typedTextLabel = `Use "${localValue}"`;
  const total = matchingAutoCompleteOptions.length + (showTypedTextOption ? 1 : 0);
  const expanded = !rateLimitVisible && total > 0;
  const noticeVisible = rateLimitVisible && rateLimitSecondsLeft > 0;
  let screenReaderSelectionText = '';
  // Once in the list, the option it is on is what is read.
  if (expanded && value && arrowCounter === -1) {
    if (matchingAutoCompleteOptions.length === 0) {
      screenReaderSelectionText = `No matches found for ${value}. Use the down arrow key and the enter or tab key to keep the text as typed.`;
    } else {
      const matches = matchingAutoCompleteOptions.length;
      screenReaderSelectionText = `${matches} match${
        matches > 1 ? 'es' : ''
      } found for ${value}. Use the up and down arrow keys to browse the options. Use the enter or tab key to choose a selection or continue typing to narrow down the options.`;
    }
  }

  const configuration = apiConfiguration();
  const cardsApi = new CardsApi(configuration);
  const templatesApi = new TemplatesApi(configuration);
  const feturesApi = new FeaturesApi(configuration);

  const handleLookupError = (e: unknown) => {
    const retryAfter = rateLimitRetryAfterSeconds(e, RATE_LIMIT_FALLBACK_SECONDS);
    if (retryAfter !== undefined) {
      setRateLimitedUntil(Date.now() + retryAfter * 1000);
      setRateLimitVisible(true);
      return;
    }
    console.error(e);
  };

  const findAllMatches = async (
    value: string,
    options?: readonly AutoCompleteOption[],
  ): Promise<AutoCompleteOption[]> => {
    const normalizedValue = normalizeStringInput(value);
    if (!options) {
      options = [];
      if (autocompleteOptions) {
        options = options.concat(autocompleteOptions);
      }
      if (!inMemory) {
        setLoading(true);
      }
      if (cardAutocomplete) {
        try {
          const cards = await cardsApi.cardsList({ q: value, limit: MAX_NUMBER_OF_MATCHING_RESULTS });
          options = options.concat(
            cards.results.map((card) => ({
              value: card.name,
              label: card.name,
              normalizedValue: normalizeStringInput(card.name),
              normalizedLabel: normalizeStringInput(card.name),
              images: getFaceImages(card),
            })),
          );
        } catch (e) {
          handleLookupError(e);
        }
      }
      if (templateAutocomplete) {
        try {
          const templates = await templatesApi.templatesList({ q: value });
          const features = await feturesApi.featuresList({
            q: value,
            status: [FeaturesListStatusEnum.Pu],
          });
          options = options.concat(
            templates.results.map((template) => ({
              value: template.name,
              label: template.name,
              normalizedValue: normalizeStringInput(template.name),
              normalizedLabel: normalizeStringInput(template.name),
            })),
            features.results.map((feature) => ({
              value: feature.name,
              label: feature.name,
              normalizedValue: normalizeStringInput(feature.name),
              normalizedLabel: normalizeStringInput(feature.name),
            })),
          );
        } catch (e) {
          handleLookupError(e);
        }
      }
      if (resultAutocomplete) {
        try {
          const results = await feturesApi.featuresList({
            q: value,
            status: [FeaturesListStatusEnum.S, FeaturesListStatusEnum.H, FeaturesListStatusEnum.C],
          });
          options = options.concat(
            results.results.map((result) => ({
              value: result.name,
              label: result.name,
              normalizedValue: normalizeStringInput(result.name),
              normalizedLabel: normalizeStringInput(result.name),
            })),
          );
        } catch (e) {
          handleLookupError(e);
        }
      }
      if (!inMemory) {
        setLoading(false);
      }
    }
    return options.filter((option) => {
      const mainMatch = option.normalizedValue?.includes(normalizedValue);

      if (mainMatch) {
        return true;
      }

      const labelMatch = option.normalizedLabel?.includes(normalizedValue);

      if (labelMatch) {
        return true;
      }

      if (option.alias) {
        return normalizedValue.match(option.alias);
      }
      return false;
    });
  };

  const findBestMatches = (totalOptions: AutoCompleteOption[], value: string) => {
    const normalizedValue = normalizeStringInput(value);
    totalOptions.sort((a, b) => {
      const indexA = a.normalizedValue.indexOf(normalizedValue);
      const indexB = b.normalizedValue.indexOf(normalizedValue);

      if (indexA === indexB) {
        return 0;
      }

      if (indexA === -1) {
        return 1;
      }
      if (indexB === -1) {
        return -1;
      }

      if (indexA < indexB) {
        return -1;
      } else if (indexB < indexA) {
        return 1;
      }

      return 0;
    });

    return totalOptions.slice(0, MAX_NUMBER_OF_MATCHING_RESULTS);
  };

  function timeout(ms: number) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  const waitForAutocomplete: () => Promise<void> = async () => {
    const id = ++lookupId.current;
    if (inMemory) {
      await timeout(AUTOCOMPLETE_DELAY);
    }
    if (id !== lookupId.current) {
      return;
    }
    if (!localValue) {
      return handleClose();
    }
    const totalOptions = await findAllMatches(localValue, autocompleteOptions);
    if (id !== lookupId.current) {
      return;
    }
    const matchingOptions = findBestMatches(totalOptions, localValue);
    setMatchingAutoCompleteOptions(matchingOptions);
    setResultsOpen(true);
  };

  const lookupAutoComplete = async () => {
    if (!active || rateLimitedUntil !== null) {
      return;
    }
    if (!localValue) {
      return handleClose();
    }
    waitForAutocomplete();
  };

  const handleClose = () => {
    lookupId.current++;
    setArrowCounter(-1);
    setMatchingAutoCompleteOptions([]);
    setResultsOpen(false);
    setRateLimitVisible(false);
  };

  const handleChange = (rawValue: string) => {
    const value = normalizeQuotes(rawValue);
    setLocalValue(value);
    if (rateLimitedUntil !== null) {
      setRateLimitVisible(true);
    }
    if (onChange) {
      onChange(value);
    }
  };

  useEffect(() => {
    if (rateLimitedUntil === null) {
      setRateLimitSecondsLeft(0);
      setRateLimitVisible(false);
      return;
    }
    const tick = () => {
      const secondsLeft = Math.ceil((rateLimitedUntil - Date.now()) / 1000);
      if (secondsLeft <= 0) {
        setRateLimitedUntil(null);
      } else {
        setRateLimitSecondsLeft(secondsLeft);
      }
    };
    tick();
    const interval = setInterval(tick, 1000);
    return () => clearInterval(interval);
  }, [rateLimitedUntil]);

  useEffect(() => {
    if (firstRender) {
      setFirstRender(false);
      return;
    }
    if (!debouncedLocalValue || !active) {
      return;
    }
    lookupAutoComplete();
  }, [debouncedLocalValue, active, autocompleteOptions, rateLimitedUntil]);

  const handleAutocompleteItemHover = (index: number) => {
    setArrowCounter(index);
  };

  const handleSelect = (selection: AutoCompleteOption) => {
    const value = useValueForInput ? selection.value : selection.label;
    if (value !== localValue) {
      setLocalValue(value);
      setFills(fills + 1);
    }
    if (onChange) {
      onChange(value);
    }
    if (onSelect) {
      onSelect(value);
    }
    setFirstRender(true);
    handleClose();
  };

  const handleTypedTextSelect = () => {
    if (onSelect) {
      onSelect(localValue);
    }
    debounceControl.cancel();
    handleClose();
  };

  const selectHighlighted = (e: React.KeyboardEvent<HTMLInputElement>) => {
    const selection = matchingAutoCompleteOptions[arrowCounter];
    if (selection) {
      e.preventDefault();
      handleSelect(selection);
    } else if (showTypedTextOption && arrowCounter === typedTextIndex) {
      e.preventDefault();
      handleTypedTextSelect();
    }
  };

  const scrollToSelection = () => {
    if (!resultsRef.current) {
      return;
    }
    const nodes = resultsRef.current.querySelectorAll<HTMLLIElement>('li:not([inert] *)');
    const li = nodes[arrowCounter];
    if (!li) {
      return;
    }
    resultsRef.current.scrollTop = li.offsetTop - 50;
  };

  const handleArrowDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    if (arrowCounter + 1 < total) {
      setArrowCounter(arrowCounter + 1);
    }
    scrollToSelection();
  };
  const handleArrowUp = (e: React.KeyboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    if (arrowCounter >= 0) {
      setArrowCounter(arrowCounter - 1);
    }
    scrollToSelection();
  };

  const focusInput = () => {
    if (inputRef.current) {
      inputRef.current.focus();
    }
  };

  const handleClick = (item: AutoCompleteOption) => {
    handleSelect(item);
    focusInput();
  };

  const handleTypedTextClick = () => {
    handleTypedTextSelect();
    focusInput();
  };

  const handleKeydown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') {
      handleArrowDown(e);
    } else if (e.key === 'ArrowUp') {
      handleArrowUp(e);
    } else if (e.key === 'Enter' || e.key === 'Tab') {
      selectHighlighted(e);
    } else if (e.key === 'Escape' && expanded) {
      e.preventDefault();
      handleClose();
    }
  };

  return (
    <div className={styles.autocompleteContainer}>
      {label && (
        <label className="sr-only" htmlFor={inputId}>
          {label}
        </label>
      )}
      <input
        id={inputId}
        ref={inputRef}
        value={localValue}
        type="text"
        {...(active && {
          role: 'combobox',
          'aria-autocomplete': 'list',
          'aria-expanded': expanded,
          'aria-controls': expanded ? listId : undefined,
          'aria-activedescendant': expanded && arrowCounter !== -1 ? `${listId}-${arrowCounter}` : undefined,
        })}
        aria-invalid={invalid}
        aria-describedby={describedBy}
        data-popup={expanded || noticeVisible ? 'below' : undefined}
        // Another placeholder fades in with an input of its own.
        key={placeholder}
        placeholder={placeholder}
        className={classNames('input', inputClassName, hasError && 'error', filledText(fills))}
        autoComplete="off"
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck="false"
        onChange={(e) => handleChange(e.target.value)}
        onBlur={active ? handleClose : undefined}
        onKeyDown={handleKeydown}
        maxLength={maxLength}
      />
      <Reveal fade className="absolute right-5 top-2">
        {loading && <Loader />}
      </Reveal>
      <div role="status" aria-live="polite" className={`sr-only`}>
        {screenReaderSelectionText}
      </div>
      <Reveal className={styles.popup}>
        {noticeVisible && (
          <div key="notice" role="status" aria-live="polite" className={styles.autocompleteNotice}>
            Too many suggestion requests. Please wait{' '}
            <Swap inline id={rateLimitSecondsLeft}>
              {formatDuration(rateLimitSecondsLeft)}
            </Swap>{' '}
            before typing again.
          </div>
        )}
        {expanded && (
          // Pressing an option leaves the focus in the input, which closes the list once it loses it.
          <div key="results" className={styles.autocompleteResults} onMouseDown={(event) => event.preventDefault()}>
            <div ref={resultsRef}>
              <Swap id={matchingAutoCompleteOptions.map(({ label }) => label).join('\n')}>
                <ul role="listbox" id={listId} aria-label={label ?? 'Suggestions'}>
                  {matchingAutoCompleteOptions.map((item, index) => (
                    <li
                      key={index}
                      role="option"
                      id={`${listId}-${index}`}
                      aria-selected={index === arrowCounter}
                      className={classNames(styles.autocompleteResult, index === arrowCounter && styles.active)}
                      onClick={() => handleClick(item)}
                      onMouseOver={() => handleAutocompleteItemHover(index)}
                    >
                      {cardAutocomplete ? (
                        <CardTooltip images={item.images} disableTapPreview>
                          <TextWithMagicSymbol text={item.label} />
                        </CardTooltip>
                      ) : (
                        <TextWithMagicSymbol text={item.label} />
                      )}
                    </li>
                  ))}
                  {showTypedTextOption && (
                    <li
                      role="option"
                      id={`${listId}-${typedTextIndex}`}
                      aria-selected={typedTextIndex === arrowCounter}
                      className={classNames(
                        styles.autocompleteResult,
                        styles.typedTextResult,
                        typedTextIndex === arrowCounter && styles.active,
                      )}
                      onClick={handleTypedTextClick}
                      onMouseOver={() => handleAutocompleteItemHover(typedTextIndex)}
                    >
                      {typedTextLabel}
                    </li>
                  )}
                </ul>
              </Swap>
            </div>
          </div>
        )}
      </Reveal>
    </div>
  );
};

export default AutocompleteInput;
