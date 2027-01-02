import ArtCircle from 'components/card/ArtCircle/ArtCircle';
import Link from 'next/link';
import MultiSearchInput, { InputData, OperatorOption } from 'components/search/MultiSearchInput/MultiSearchInput';
import ChoiceField from 'components/ui/ChoiceField/ChoiceField';
import Reveal from 'components/layout/Reveal/Reveal';
import Swap from 'components/layout/Swap/Swap';
import { DEFAULT_VENDOR } from 'lib/constants';
import React, { useEffect, useState } from 'react';
import COLOR_AUTOCOMPLETES from 'lib/search/colorAutocompletes';
import styles from './advanced-search.module.scss';
import { useRouter } from 'next/router';
import SpellbookHead from 'components/layout/SpellbookHead/SpellbookHead';
import { SpellbookIcon } from 'components/ui/Icon/Icon';
import { LEGALITY_FORMATS } from 'lib/combo/legality';
import { ExplainQueryApi } from '@space-cow-media/spellbook-client';
import { apiConfiguration } from 'services/api.service';
import { useDebounce } from 'use-debounce';
import classNames from 'lib/react/classNames';
import { MAX_SALT } from 'lib/salt/salt';

const EXPLANATION_DELAY = 500;

const DECIMAL_NUMBER = /^(\d+\.?\d*|\.\d+)$/;

function integerError(value: string): string {
  return Number.isInteger(Number(value)) ? '' : 'Contains a non-integer. Use a full number instead.';
}

function decimalError(value: string, max?: number): string {
  if (value && !DECIMAL_NUMBER.test(value)) {
    return 'Contains an invalid number. Use a number like 2.5 instead.';
  }
  if (max !== undefined && Number(value) > max) {
    return `Contains a number above ${max}. Use a number from 0 to ${max} instead.`;
  }
  return '';
}

interface TagOption {
  name: string;
  label: string;
  labelIcon?: SpellbookIcon;
  description?: string;
}

const CARD_OPERATOR_OPTIONS: readonly OperatorOption[] = [
  {
    operator: ':',
    label: 'Has card with name',
    placeholder: 'ex: isochron',
  },
  {
    operator: '=',
    label: 'Has card with exact name',
    placeholder: 'ex: basalt monolith',
  },
  {
    operator: ':',
    negate: true,
    label: 'Does not have card with name',
    placeholder: 'ex: isochron',
  },
  {
    operator: '=',
    negate: true,
    label: 'Does not have card with exact name',
    placeholder: 'ex: basalt monolith',
  },
];

const CARD_AMOUNT_OPERATOR_OPTIONS: readonly OperatorOption[] = [
  { operator: '=', label: 'Contains exactly x cards (number)', numeric: true },
  {
    operator: '>=',
    label: 'Contains at least x cards (number)',
    numeric: true,
  },
  {
    operator: '<',
    label: 'Contains less than x cards (number)',
    numeric: true,
  },
];

const CARD_TYPE_OPERATOR_OPTIONS: readonly OperatorOption[] = [
  {
    operator: ':',
    label: 'Contains the phrase',
    placeholder: 'ex: sorcery, instant, artifact',
  },
  {
    operator: '=',
    label: 'Is exactly',
    placeholder: 'ex: sorcery, instant, artifact',
  },
  {
    operator: ':',
    negate: true,
    label: 'Does not contain the phrase',
    placeholder: 'ex: sorcery, instant, artifact',
  },
  {
    operator: '=',
    negate: true,
    label: 'Is not exactly',
    placeholder: 'ex: sorcery, instant, artifact',
  },
  {
    operator: ':',
    label: "All cards' types must contain the phrase",
    placeholder: 'ex: sorcery, instant, artifact',
    prefix: 'all-',
  },
  {
    operator: '=',
    label: "All cards' types must be exactly",
    placeholder: 'ex: sorcery, instant, artifact',
    prefix: 'all-',
  },
  {
    operator: ':',
    label: "Not all cards' types must contain the phrase",
    placeholder: 'ex: sorcery, instant, artifact',
    prefix: 'all-',
    negate: true,
  },
];

const CARD_ORACLE_TEXT_OPERATOR_OPTIONS: readonly OperatorOption[] = [
  {
    operator: ':',
    label: 'Contains the phrase',
    placeholder: 'ex: mana, untap, additional',
  },
  { operator: '=', label: 'Is exactly' },
  {
    operator: ':',
    negate: true,
    label: 'Does not contain the phrase',
    placeholder: 'ex: mana, untap, additional',
  },
  { operator: '=', label: 'Is not exactly', negate: true },
  {
    operator: ':',
    label: "All cards' text must contain the phrase",
    placeholder: 'ex: mana, untap, additional',
    prefix: 'all-',
  },
  {
    operator: ':',
    label: "Not all cards' text must contain the phrase",
    placeholder: 'ex: mana, untap, additional',
    prefix: 'all-',
    negate: true,
  },
];

const CARD_KEYWORD_OPERATOR_OPTIONS: readonly OperatorOption[] = [
  {
    operator: ':',
    label: 'Has the keyword',
    placeholder: 'ex: cycling, delve, partner',
  },
  {
    operator: ':',
    negate: true,
    label: 'Does not have the keyword',
    placeholder: 'ex: cycling, delve, partner',
  },
  {
    operator: ':',
    label: "All cards' text must contain the keyword",
    placeholder: 'ex: cycling, delve, partner',
    prefix: 'all-',
  },
];

const CARD_MANA_VALUE_OPERATOR_OPTIONS: readonly OperatorOption[] = [
  {
    operator: '=',
    label: 'Has a mana value of x (number)',
    numeric: true,
  },
  {
    operator: '>=',
    label: 'Has a mana value of at least x (number)',
    numeric: true,
  },
  {
    operator: '<',
    label: 'Has a mana value of less than x (number)',
    numeric: true,
  },
  {
    operator: '=',
    label: 'Each card has a mana value of x (number)',
    numeric: true,
    prefix: 'all-',
  },
  {
    operator: '>=',
    label: 'Each card has a mana value of at least x (number)',
    numeric: true,
    prefix: 'all-',
  },
  {
    operator: '<',
    label: 'Each card has a mana value of less than x (number)',
    numeric: true,
    prefix: 'all-',
  },
];

const COLOR_IDENTITY_OPERATOR_OPTIONS: readonly OperatorOption[] = [
  {
    operator: ':',
    label: 'Is within the color identity',
  },
  {
    operator: '=',
    label: 'Is exactly the color identity',
  },
  {
    operator: ':',
    negate: true,
    label: 'Is not within the color identity',
  },
  {
    operator: '=',
    negate: true,
    label: 'Is not exactly the color identity',
  },
  {
    operator: '>=',
    label: 'Contains at least x colors (number)',
    numeric: true,
  },
  {
    operator: '<',
    label: 'Contains less than x colors (number)',
    numeric: true,
  },
  { operator: '=', label: 'Contains exactly x colors (number)', numeric: true },
];

const COMBO_DATA_OPERATOR_OPTIONS: readonly OperatorOption[] = [
  {
    operator: ':',
    label: 'Contains the phrase',
    placeholder: 'ex: mana, untap, additional',
  },
  { operator: '=', label: 'Is exactly' },
  { operator: '>=', label: 'Contains at least x (number)', numeric: true },
  { operator: '<', label: 'Contains less than x (number)', numeric: true },
  {
    operator: ':',
    negate: true,
    label: 'Does not contain the phrase',
    placeholder: 'ex: mana, untap, additional',
  },
  { operator: '=', label: 'Is not exactly', negate: true },
];

const RESULTS_OPERATOR_OPTIONS: readonly OperatorOption[] = [
  {
    operator: ':',
    label: 'Contains the phrase',
    placeholder: 'ex: mana, untap, additional',
  },
  {
    operator: '=',
    label: 'Is exactly',
    placeholder: 'ex: Infinite Colorless Mana',
  },
  {
    operator: ':',
    negate: true,
    label: 'Does not contain the phrase',
    placeholder: 'ex: mana, untap, additional',
  },
  {
    operator: '=',
    negate: true,
    label: 'Is not exactly',
    placeholder: 'ex: Infinite Colorless Mana',
  },
  { operator: '>=', label: 'Contains at least x (number)', numeric: true },
  { operator: '<', label: 'Contains less than x (number)', numeric: true },
  { operator: '=', label: 'Contains exactly x (number)', numeric: true },
  {
    operator: ':',
    label: 'All the results contain the phrase',
    placeholder: 'ex: mana, untap, additional',
    prefix: 'all-',
  },
  {
    operator: ':',
    label: 'Not all the results contain the phrase',
    placeholder: 'ex: mana, untap, additional',
    prefix: 'all-',
    negate: true,
  },
];

const TAGS_OPTIONS: readonly TagOption[] = [
  {
    name: 'spoiler',
    label: 'Contains a spoiler/previewed card',
    labelIcon: 'eye',
  },
  {
    name: 'commander',
    label: 'Does the combo require a commander?',
    labelIcon: 'commandZone',
  },
  {
    name: 'featured',
    label: 'Is the combo featured in the home page?',
    labelIcon: 'star',
  },
  {
    name: 'complete',
    label: 'Is the combo complete?',
    labelIcon: 'complete',
    description: "Complete combos don't need additional cards to be relevant when played.",
  },
];

const COMMANDER_OPTIONS: readonly OperatorOption[] = [
  {
    operator: ':',
    label: 'Requires a commander whose name contains the phrase',
    placeholder: 'ex: Krark',
  },
  {
    operator: '=',
    label: 'Requires a commander whose name is exactly',
    placeholder: 'ex: Krark, the Thumbless',
  },
  {
    operator: ':',
    negate: true,
    label: 'Does not require a commander whose name contains the phrase',
    placeholder: 'ex: Krark',
  },
  {
    operator: '=',
    negate: true,
    label: 'Does not require a commander whose name is exactly',
    placeholder: 'ex: Krark, the Thumbless',
  },
];

const POPULARITY_OPTIONS: readonly OperatorOption[] = [
  { operator: '>=', label: 'In at least x decks (number)', numeric: true },
  { operator: '<', label: 'In less than x decks (number)', numeric: true },
  { operator: '=', label: 'In exactly x decks (number)', numeric: true },
];

const SALT_OPTIONS: readonly OperatorOption[] = [
  { operator: '>=', label: `Salt at least x (0 to ${MAX_SALT})`, placeholder: 'ex: 2.5', numeric: true },
  { operator: '<=', label: `Salt at most x (0 to ${MAX_SALT})`, placeholder: 'ex: 1.5', numeric: true },
];

const PRICE_OPTIONS: readonly OperatorOption[] = [
  {
    operator: '<=',
    label: 'Costs at most x',
    placeholder: 'ex: 7.5',
    numeric: true,
  },
  {
    operator: '>=',
    label: 'Costs at least x',
    placeholder: 'ex: 7.5',
    numeric: true,
  },
  {
    operator: '=',
    label: 'Costs exactly x',
    placeholder: 'ex: 7.5',
    numeric: true,
  },
];

const TAG_CHOICES = [
  { value: 'true', label: 'Yes' },
  { value: 'false', label: 'No' },
  { value: 'null', label: 'Either' },
] as const;

const PRICE_VENDORS: readonly { value: string; label: string }[] = [
  {
    value: 'cardkingdom',
    label: 'Card Kingdom',
  },
  {
    value: 'tcgplayer',
    label: 'TCGPlayer',
  },
  {
    value: 'cardmarket',
    label: 'Cardmarket',
  },
];

const LEGALITY_OPERATOR_OPTIONS: OperatorOption[] = [
  {
    operator: ':',
    label: 'Is legal in the format',
  },
  {
    operator: ':',
    label: 'Is not legal in the format',
    negate: true,
  },
];

const BRACKET_OPERATOR_OPTIONS: readonly OperatorOption[] = [
  {
    operator: '<=',
    label: 'Fits bracket, at least as a judgement call',
    placeholder: 'ex: 3',
    numeric: true,
  },
  {
    operator: '>',
    label: "Doesn't fit bracket",
    placeholder: 'ex: 3',
    numeric: true,
  },
  {
    operator: '=',
    label: 'Lowest bracket it fits is',
    placeholder: 'ex: 3',
    numeric: true,
  },
];

interface SelectedTag extends TagOption {
  selected?: boolean;
}

interface Data {
  cards: readonly InputData[];
  templates: readonly InputData[];
  cardAmounts: readonly InputData[];
  cardTypes: readonly InputData[];
  oracleText: readonly InputData[];
  cardKeywords: readonly InputData[];
  manaValue: readonly InputData[];
  colorIdentity: readonly InputData[];
  prerequisites: readonly InputData[];
  steps: readonly InputData[];
  results: readonly InputData[];
  tags: readonly SelectedTag[];
  commanders: readonly InputData[];
  popularity: readonly InputData[];
  salt: readonly InputData[];
  prices: readonly InputData[];
  vendor: string;
  format: readonly InputData[];
  bracket: readonly InputData[];
  validationError: boolean;
}

/* A term of the query, with the start of it that only changes along with what is asked of the value typed. */
interface QueryTerm {
  key: string;
  start: string;
  text: string;
}

const AdvancedSearch: React.FC = () => {
  const router = useRouter();
  const [formState, setFormStateHook] = useState<Data>({
    cards: [{ ...CARD_OPERATOR_OPTIONS[0], value: '' }],
    templates: [{ ...CARD_OPERATOR_OPTIONS[0], value: '' }],
    cardAmounts: [{ ...CARD_AMOUNT_OPERATOR_OPTIONS[0], value: '' }],
    cardTypes: [{ ...CARD_TYPE_OPERATOR_OPTIONS[0], value: '' }],
    oracleText: [{ ...CARD_ORACLE_TEXT_OPERATOR_OPTIONS[0], value: '' }],
    cardKeywords: [{ ...CARD_KEYWORD_OPERATOR_OPTIONS[0], value: '' }],
    manaValue: [{ ...CARD_MANA_VALUE_OPERATOR_OPTIONS[0], value: '' }],
    colorIdentity: [{ ...COLOR_IDENTITY_OPERATOR_OPTIONS[0], value: '' }],
    prerequisites: [{ ...COMBO_DATA_OPERATOR_OPTIONS[0], value: '' }],
    steps: [{ ...COMBO_DATA_OPERATOR_OPTIONS[0], value: '' }],
    results: [{ ...RESULTS_OPERATOR_OPTIONS[0], value: '' }],
    tags: TAGS_OPTIONS.map((tag) => ({ ...tag })),
    commanders: [{ ...COMMANDER_OPTIONS[0], value: '' }],
    popularity: [{ ...POPULARITY_OPTIONS[0], value: '' }],
    salt: [{ ...SALT_OPTIONS[0], value: '' }],
    prices: [{ ...PRICE_OPTIONS[0], value: '' }],
    vendor: DEFAULT_VENDOR,
    format: [{ ...LEGALITY_OPERATOR_OPTIONS[0], value: '' }],
    bracket: [{ ...BRACKET_OPERATOR_OPTIONS[0], value: '' }],
    validationError: false,
  });

  const {
    cards,
    templates,
    cardAmounts,
    cardTypes,
    oracleText,
    cardKeywords,
    manaValue,
    colorIdentity,
    prerequisites,
    steps,
    results,
    tags,
    commanders,
    popularity,
    salt,
    prices,
    vendor,
    format,
    bracket,
    validationError,
  } = formState;

  function setFormState(changes: Partial<typeof formState>) {
    setFormStateHook({ ...formState, ...changes });
  }

  const hasPriceInQuery = !!prices.find(({ value }) => !!value.trim());

  const validate = () => {
    let hasValidationError = false;
    let changed = false;

    function check(input: InputData, numberError: (_value: string) => string) {
      const error = input.numeric ? numberError(input.value.trim()) : '';

      if (error) {
        hasValidationError = true;
      }

      if (error != input.error) {
        input.error = error;
        changed = true;
      }
    }
    const val = (input: InputData) => check(input, integerError);
    const valDecimal = (input: InputData) => check(input, (value) => decimalError(value));
    const valSalt = (input: InputData) => check(input, (value) => decimalError(value, MAX_SALT));
    const newFormState = { ...formState };
    newFormState.cards.forEach(val);
    newFormState.templates.forEach(val);
    newFormState.cardAmounts.forEach(val);
    newFormState.cardTypes.forEach(val);
    newFormState.oracleText.forEach(val);
    newFormState.cardKeywords.forEach(val);
    newFormState.manaValue.forEach(val);
    newFormState.colorIdentity.forEach(val);
    newFormState.prerequisites.forEach(val);
    newFormState.steps.forEach(val);
    newFormState.results.forEach(val);
    newFormState.commanders.forEach(val);
    newFormState.popularity.forEach(val);
    newFormState.salt.forEach(valSalt);
    newFormState.prices.forEach(valDecimal);
    newFormState.bracket.forEach(val);
    if (hasValidationError != newFormState.validationError) {
      changed = true;
      newFormState.validationError = hasValidationError;
    }
    if (changed) {
      setFormStateHook(newFormState);
    }
  };

  useEffect(() => {
    validate();
  }, [
    cards,
    templates,
    cardAmounts,
    cardTypes,
    oracleText,
    cardKeywords,
    manaValue,
    colorIdentity,
    prerequisites,
    steps,
    results,
    tags,
    commanders,
    popularity,
    salt,
    prices,
    vendor,
    format,
    bracket,
  ]);

  const getQueryTerms = () => {
    const terms: QueryTerm[] = [];

    function makeQueryFunction(key: string, field = key): (_input: InputData, _index: number) => void {
      return (input: InputData, index: number) => {
        let value = input.value.trim();
        const negated = input.negate ?? false;
        const numeric = input.numeric ?? false;
        const isSimpleValue = numeric || /^[\w\d]*$/.test(value);
        let operator = input.operator;
        let keyInQuery = key;
        const isSimpleCardValue = isSimpleValue && keyInQuery === 'card' && operator === ':' && !negated;

        if (!value) {
          return;
        }

        let quotes = '';

        if (!isSimpleValue) {
          quotes = '"';

          if (value.includes(quotes)) {
            // quotes = "'";
            value = value.replace(/"/g, '\\"');
          }
        }

        if (isSimpleCardValue) {
          keyInQuery = '';
          operator = '';
        } else if (numeric) {
          if (keyInQuery === 'ci') {
            keyInQuery = 'colors';
          } else if (keyInQuery === 'popularity') {
            keyInQuery = 'decks';
          } else if (keyInQuery === 'price') {
            keyInQuery = vendor;
          } else if (
            keyInQuery !== 'mv' &&
            keyInQuery !== 'pre' &&
            keyInQuery !== 'prereq' &&
            keyInQuery !== 'bracket' &&
            keyInQuery !== 'salt'
          ) {
            keyInQuery += 's';
          }
        }
        if (input.prefix) {
          keyInQuery = `${input.prefix}${keyInQuery}`;
        }
        if (negated) {
          keyInQuery = `-${keyInQuery}`;
        }

        const start = `${keyInQuery}${operator}`;
        terms.push({ key: `${field}-${index}`, start, text: `${start}${quotes}${value}${quotes}` });
      };
    }

    function makeQueryFunctionForTags(): (_tag: SelectedTag) => void {
      return (tag: SelectedTag) => {
        if (tag.selected !== undefined) {
          const text = `${tag.selected ? '' : '-'}is:${tag.name}`;
          terms.push({ key: tag.name, start: text, text });
        }
      };
    }
    cards.forEach(makeQueryFunction('card'));
    templates.forEach(makeQueryFunction('template'));
    cardAmounts.forEach(makeQueryFunction('card', 'cards'));
    cardTypes.forEach(makeQueryFunction('type'));
    oracleText.forEach(makeQueryFunction('oracle'));
    cardKeywords.forEach(makeQueryFunction('keyword'));
    manaValue.forEach(makeQueryFunction('mv'));
    colorIdentity.forEach(makeQueryFunction('ci'));
    prerequisites.forEach(makeQueryFunction('prereq'));
    steps.forEach(makeQueryFunction('step'));
    results.forEach(makeQueryFunction('result'));
    tags.forEach(makeQueryFunctionForTags());
    commanders.forEach(makeQueryFunction('commander'));
    popularity.forEach(makeQueryFunction('popularity'));
    salt.forEach(makeQueryFunction('salt'));
    prices.forEach(makeQueryFunction('price'));
    format.forEach(makeQueryFunction('legal'));
    bracket.forEach(makeQueryFunction('bracket'));

    return terms;
  };

  const queryTerms = getQueryTerms();
  const query = queryTerms.map(({ text }) => text).join(' ');

  const [debouncedQuery] = useDebounce(query, EXPLANATION_DELAY);
  // Kept together with the query it describes, so an explanation is never presented as the meaning
  // of a query the user has since edited.
  const [explanation, setExplanation] = useState<{ query: string; text: string } | null>(null);

  useEffect(() => {
    if (!debouncedQuery) {
      setExplanation(null);
      return;
    }
    let outdated = false;
    const explainQueryApi = new ExplainQueryApi(apiConfiguration());
    explainQueryApi
      .explainQueryRetrieve({ q: debouncedQuery })
      .then((result) => {
        if (!outdated) {
          setExplanation({ query: debouncedQuery, text: result.explanation });
        }
      })
      .catch(() => {
        // The form only builds valid queries, so this is a transient failure: record the attempt
        // anyway, otherwise the pending message would linger forever.
        if (!outdated) {
          setExplanation({ query: debouncedQuery, text: '' });
        }
      });
    return () => {
      outdated = true;
    };
  }, [debouncedQuery]);

  function handleSubmit(_: FormData) {
    'use server';

    if (validationError) {
      return;
    }

    router.push({
      pathname: '/search/',
      query: {
        q: query,
      },
    });
  }

  return (
    <>
      <SpellbookHead
        title="Commander Spellbook: Advanced Search"
        description="Advanced search form for searching through Commander Spellbook EDH combos."
      />
      <div className={`${styles.container} container`}>
        <ArtCircle cardName="Tribute Mage" className="m-auto md:block hidden" />
        <h1 className="heading-title">Advanced Search</h1>
        <p className="text-center">
          For more information on the syntax for searches,&nbsp;
          <Link href="/syntax-guide/">check out the Syntax Guide.</Link>
        </p>
      </div>

      <form action={handleSubmit}>
        <div id="card-name-inputs" className={`${styles.container} container`}>
          <MultiSearchInput
            value={cards}
            onChange={(cards) => setFormState({ cards })}
            cardAutocomplete={true}
            acceptsAnyText
            label="Card Names"
            labelIcon="signature"
            operatorOptions={CARD_OPERATOR_OPTIONS}
          />
        </div>

        <div id="card-amount-inputs" className={`${styles.container} container`}>
          <MultiSearchInput
            value={cardAmounts}
            onChange={(cardAmounts) => setFormState({ cardAmounts })}
            label="Number of Cards"
            labelIcon="hashtag"
            pluralLabel="Number of Cards"
            operatorOptions={CARD_AMOUNT_OPERATOR_OPTIONS}
          />
        </div>

        <div id="template-name-inputs" className={`${styles.container} container`}>
          <MultiSearchInput
            value={templates}
            onChange={(templates) => setFormState({ templates })}
            templateAutocomplete={true}
            acceptsAnyText
            label="Template Card Names"
            labelIcon="template"
            operatorOptions={CARD_OPERATOR_OPTIONS}
          />
        </div>

        <div id="card-type-inputs" className={`${styles.container} container`}>
          <MultiSearchInput
            value={cardTypes}
            onChange={(cardTypes) => setFormState({ cardTypes })}
            label="Card Type Line"
            labelIcon="seedling"
            pluralLabel="Card Type Lines"
            operatorOptions={CARD_TYPE_OPERATOR_OPTIONS}
          />
        </div>

        <div id="card-oracle-inputs" className={`${styles.container} container`}>
          <MultiSearchInput
            value={oracleText}
            onChange={(oracleText) => setFormState({ oracleText })}
            label="Oracle Text"
            labelIcon="fileLines"
            pluralLabel="Oracle Text"
            operatorOptions={CARD_ORACLE_TEXT_OPERATOR_OPTIONS}
          />
        </div>

        <div id="card-keywords-inputs" className={`${styles.container} container`}>
          <MultiSearchInput
            value={cardKeywords}
            onChange={(cardKeywords) => setFormState({ cardKeywords })}
            label="Card Keyword"
            labelIcon="key"
            pluralLabel="Card Keywords"
            operatorOptions={CARD_KEYWORD_OPERATOR_OPTIONS}
          />
        </div>

        <div id="card-mana-value-inputs" className={`${styles.container} container`}>
          <MultiSearchInput
            value={manaValue}
            onChange={(manaValue) => setFormState({ manaValue })}
            label="Mana Value"
            labelIcon="coins"
            pluralLabel="Card Mana Values"
            operatorOptions={CARD_MANA_VALUE_OPERATOR_OPTIONS}
          />
        </div>

        <div id="color-identity-inputs" className={`${styles.container} container`}>
          <MultiSearchInput
            value={colorIdentity}
            onChange={(colorIdentity) => setFormState({ colorIdentity })}
            label="Color Identity"
            labelIcon="palette"
            pluralLabel="Color Identities"
            operatorOptions={COLOR_IDENTITY_OPERATOR_OPTIONS}
            autocompleteOptions={COLOR_AUTOCOMPLETES}
            defaultPlaceholder="ex: wug, temur, colorless, black"
            useValueForAutocompleteInput
          />
        </div>

        <div id="prerequisite-inputs" className={`${styles.container} container`}>
          <MultiSearchInput
            value={prerequisites}
            onChange={(prerequisites) => setFormState({ prerequisites })}
            defaultPlaceholder="all permanents on the battlefield"
            label="Prerequisite"
            labelIcon="listCheck"
            operatorOptions={COMBO_DATA_OPERATOR_OPTIONS}
          />
        </div>

        <div id="step-inputs" className={`${styles.container} container`}>
          <MultiSearchInput
            value={steps}
            onChange={(steps) => setFormState({ steps })}
            label="Step"
            labelIcon="listOl"
            operatorOptions={COMBO_DATA_OPERATOR_OPTIONS}
          />
        </div>

        <div id="result-inputs" className={`${styles.container} container`}>
          <MultiSearchInput
            value={results}
            onChange={(results) => setFormState({ results })}
            resultAutocomplete={true}
            acceptsAnyText
            label="Result"
            labelIcon="infinity"
            operatorOptions={COMBO_DATA_OPERATOR_OPTIONS}
            defaultPlaceholder="ex: win the game"
          />
        </div>

        <div id="commander-inputs" className={`${styles.container} container`}>
          <MultiSearchInput
            value={commanders}
            onChange={(commanders) => setFormState({ commanders })}
            cardAutocomplete={true}
            acceptsAnyText
            label="Commander"
            labelIcon="commandZone"
            operatorOptions={COMMANDER_OPTIONS}
            defaultPlaceholder="ex: Codie, Vociferous Codex"
          />
        </div>

        <div id="popularity-inputs" className={`${styles.container} container`}>
          <MultiSearchInput
            value={popularity}
            onChange={(popularity) => setFormState({ popularity })}
            label="Popularity"
            labelIcon="arrowUpRightDots"
            pluralLabel="Popularity"
            operatorOptions={POPULARITY_OPTIONS}
          />
        </div>

        <div id="salt-inputs" className={`${styles.container} container`}>
          <MultiSearchInput
            value={salt}
            onChange={(salt) => setFormState({ salt })}
            label="Salt"
            labelIcon="salt"
            pluralLabel="Salt"
            operatorOptions={SALT_OPTIONS}
          />
        </div>

        <div id="price-inputs" className={`${styles.container} container`}>
          <MultiSearchInput
            value={prices}
            onChange={(prices) => setFormState({ prices })}
            label="Price"
            labelIcon="dollarSign"
            pluralLabel="Price"
            operatorOptions={PRICE_OPTIONS}
          />
        </div>

        <Reveal>
          {hasPriceInQuery && (
            <div id="vendor" className={`${styles.container} container`}>
              <ChoiceField
                label="Card Vendor"
                icon="cartShopping"
                options={PRICE_VENDORS}
                value={vendor}
                onChange={(vendor) => setFormState({ vendor })}
              />
            </div>
          )}
        </Reveal>

        <div id="format" className={`${styles.container} container`}>
          <MultiSearchInput
            value={format}
            operatorOptions={LEGALITY_OPERATOR_OPTIONS}
            selectOptions={LEGALITY_FORMATS}
            label="Format"
            labelIcon="scaleBalanced"
            onChange={(format) => setFormState({ format })}
          />
        </div>

        <div id="bracket-inputs" className={`${styles.container} container`}>
          <MultiSearchInput
            value={bracket}
            onChange={(bracket) => setFormState({ bracket })}
            label="Bracket"
            labelIcon="bracket"
            operatorOptions={BRACKET_OPERATOR_OPTIONS}
          />
        </div>

        {tags.map((tagOption, tagIndex) => (
          <div id={`${tagOption.name}-tag`} className={`${styles.container} container`} key={tagIndex}>
            <ChoiceField
              label={tagOption.label}
              icon={tagOption.labelIcon}
              hint={tagOption.description}
              options={TAG_CHOICES}
              value={tagOption.selected?.toString() ?? 'null'}
              onChange={(tag) => {
                setFormState({
                  tags: tags.map((t, i) =>
                    i === tagIndex
                      ? {
                          ...t,
                          selected: tag === 'null' ? undefined : tag === 'true',
                        }
                      : t,
                  ),
                });
              }}
            />
          </div>
        ))}

        <div className={`${styles.container} container text-center pb-8`}>
          <div className={`${styles.search} flex flex-row items-stretch`}>
            <button id="advanced-search-submit-button" type="submit" className={`button main ${styles.submitButton}`}>
              Search&nbsp;With&nbsp;Query
            </button>

            <div id="search-query" className={styles.searchQuery} aria-hidden="true">
              <Swap id={query ? 'query' : 'suggestion'}>
                {query ? (
                  <span className={styles.terms}>
                    <Reveal inline>
                      {queryTerms.map(({ key, start, text }) => (
                        <Swap key={key} inline id={start}>
                          {`${text} `}
                        </Swap>
                      ))}
                    </Reveal>
                  </span>
                ) : (
                  <span className={styles.suggestion}>
                    (your query will populate here when you've entered any search terms)
                  </span>
                )}
              </Swap>
            </div>
          </div>

          <Reveal>
            {query && (
              <div
                id="search-query-explanation"
                className={classNames(styles.searchQueryExplanation, explanation?.query !== query && styles.pending)}
              >
                <Swap id={explanation?.text}>
                  {explanation ? explanation.text : 'Working out what this query means…'}
                </Swap>
              </div>
            )}
          </Reveal>

          <div id="advanced-search-validation-error" className="text-danger dark:text-secondary p-4">
            <Swap id={String(validationError)}>
              {validationError && 'Check for errors in your search terms before submitting.'}
            </Swap>
          </div>
        </div>
      </form>
    </>
  );
};

export default AdvancedSearch;
