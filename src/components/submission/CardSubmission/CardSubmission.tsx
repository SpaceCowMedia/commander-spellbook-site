import AutocompleteInput from 'components/search/AutocompleteInput/AutocompleteInput';
import { useEffect, useRef, useState } from 'react';
import {
  Card,
  CardDetail,
  CardsApi,
  CardUsedInVariantSuggestionRequest,
  FeatureStatusEnum,
  TemplateInVariant,
  TemplateRequiredInVariantSuggestionRequest,
  TemplatesApi,
  ZoneLocationsEnum,
} from '@space-cow-media/spellbook-client';
import { useDebounce } from 'use-debounce';
import TemplateCard from 'components/card/TemplateCard/TemplateCard';
import ErrorMessage, { unhandledErrors } from 'components/submission/ErrorMessage/ErrorMessage';
import Field from 'components/submission/Field/Field';
import Reveal from 'components/layout/Reveal/Reveal';
import Swap from 'components/layout/Swap/Swap';
import ZoneSelect from './ZoneSelect/ZoneSelect';
import CardImage from 'components/card/CardImage/CardImage';
import Checkbox from 'components/ui/Checkbox/Checkbox';
import Icon from 'components/ui/Icon/Icon';
import { ComboSubmissionErrorType } from 'lib/submission/submissions';
import normalizeQuotes from 'lib/text/normalizeQuotes';
import normalizeStringInput from 'lib/text/normalizeStringInput';
import { cachedTemplateReplacements } from 'lib/card/templateReplacementsCache';
import ScryfallQueryHelp from 'components/submission/ScryfallQueryHelp/ScryfallQueryHelp';
import Alert from 'components/layout/Alert/Alert';
import freeCastingCardName from 'lib/submission/freeCastingCardName';
import { apiConfiguration } from 'services/api.service';

const CARD_GROUPS_SEARCH_LIMIT = 20;

// Card names of multi faced cards are stored as "Front Face // Back Face", while users usually type the front face only
function frontFaceName(name: string) {
  return name.split('//')[0].trim();
}

function cardKey(name: string) {
  return normalizeStringInput(frontFaceName(name));
}

async function findCardByName(name: string): Promise<CardDetail | undefined> {
  const cardsApi = new CardsApi(apiConfiguration());
  const cardsPage = await cardsApi.cardsList({ q: frontFaceName(name), limit: CARD_GROUPS_SEARCH_LIMIT });
  return cardsPage.results.find((result) => cardKey(result.name) === cardKey(name));
}

function isSubmittedTemplate(name: string, submittedTemplateNames?: string[]) {
  return !!submittedTemplateNames?.some((submitted) => submitted.trim().toLowerCase() === name.trim().toLowerCase());
}

const ZONE_STATE_FIELDS: Record<string, string> = {
  [ZoneLocationsEnum.B]: 'battlefieldCardState',
  [ZoneLocationsEnum.E]: 'exileCardState',
  [ZoneLocationsEnum.G]: 'graveyardCardState',
  [ZoneLocationsEnum.L]: 'libraryCardState',
};

// Both public features and templates are generic cards a specific card can be replaced with
export interface CardGroup {
  key: string;
  name: string;
}

interface Props {
  card?: CardUsedInVariantSuggestionRequest;
  template?: TemplateRequiredInVariantSuggestionRequest;
  onChange: (_card: CardUsedInVariantSuggestionRequest | TemplateRequiredInVariantSuggestionRequest) => void;
  onDelete: () => void;
  index: number;
  errors?: ComboSubmissionErrorType;
  onReplaceWithTemplate?: (_cardGroup: CardGroup) => void;
  submittedTemplateNames?: string[];
}
const CardSubmission = ({
  card,
  template,
  onChange,
  index,
  onDelete,
  errors,
  onReplaceWithTemplate,
  submittedTemplateNames,
}: Props) => {
  if (card && template) {
    throw new Error('CardSubmission cannot have both a card and a template');
  }
  const cardOrTemplate = card || template;
  if (!cardOrTemplate) {
    throw new Error('CardSubmission must have either a card or a template');
  }
  const isCard = !!card;
  const isTemplate = !!template;

  const [nameInput, setNameInput] = useState(card?.card || '');
  const [debouncedName] = useDebounce(nameInput, 500);
  const debouncedCardKey = cardKey(debouncedName);
  const [cardGroups, setCardGroups] = useState<{ cardName: string; groups: CardGroup[] } | undefined>(undefined);
  const [templateInput, setTemplateInput] = useState(template?.template || '');
  const [previewCard, setPreviewCard] = useState<Card | undefined>(undefined);
  const [selectedCardName, setSelectedCardName] = useState(card?.card || '');
  const freeCastingCard = freeCastingCardName(card?.card);

  const scryfallQuery = (cardOrTemplate as TemplateRequiredInVariantSuggestionRequest).scryfallQuery || '';
  const [debouncedQuery] = useDebounce(scryfallQuery, 500);
  const [queryError, setQueryError] = useState<string | null>(null);
  const [validQuery, setValidQuery] = useState<string | null>(null);

  // the preview and the card groups look up the same name, one right after the other
  const cardLookups = useRef(new Map<string, Promise<CardDetail | undefined>>());
  const lookupCard = (name: string) => {
    const key = cardKey(name);
    let lookup = cardLookups.current.get(key);
    if (!lookup) {
      lookup = findCardByName(name).catch((error) => {
        cardLookups.current.delete(key);
        throw error;
      });
      cardLookups.current.set(key, lookup);
    }
    return lookup;
  };

  const templateForPreview: TemplateInVariant | undefined = template && {
    template: {
      id: 0,
      name: template.template || '',
      scryfallQuery: debouncedQuery.trim() || null,
      scryfallApi: null,
    },
    zoneLocations: template.zoneLocations,
    battlefieldCardState: template.battlefieldCardState || '',
    exileCardState: template.exileCardState || '',
    libraryCardState: template.libraryCardState || '',
    graveyardCardState: template.graveyardCardState || '',
    mustBeCommander: template.mustBeCommander || false,
    quantity: template.quantity || 1,
  };

  useEffect(() => {
    if (!isCard) {
      return;
    }
    const name = selectedCardName.trim();
    if (!name) {
      setPreviewCard(undefined);
      return;
    }
    let cancelled = false;
    lookupCard(name)
      .then((foundCard) => {
        if (!cancelled) {
          setPreviewCard(foundCard?.imageUriFrontNormal ? foundCard : undefined);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setPreviewCard(undefined);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [selectedCardName, isCard]);

  useEffect(() => {
    if (!isCard || !onReplaceWithTemplate) {
      return;
    }
    const name = debouncedName.trim();
    if (!name) {
      setCardGroups(undefined);
      return;
    }
    let cancelled = false;
    const templatesApi = new TemplatesApi(apiConfiguration());

    const lookupCardGroups = async () => {
      const matchingCard = await lookupCard(name);
      if (!matchingCard) {
        return undefined;
      }
      const templatesPage = await templatesApi
        .templatesList({
          // a card no editor has curated yet has no id, only its oracle id
          matches: [matchingCard.oracleId ?? String(matchingCard.id)],
          limit: CARD_GROUPS_SEARCH_LIMIT,
        })
        .catch(() => undefined);
      const groups = matchingCard.features
        .filter((feature) => feature.feature.status === FeatureStatusEnum.Pu)
        .map<CardGroup>((feature) => ({
          key: `feature-${feature.id}`,
          name: feature.feature.name,
        }))
        .concat(
          (templatesPage?.results ?? []).map<CardGroup>((matchingTemplate) => ({
            key: `template-${matchingTemplate.id}`,
            name: matchingTemplate.name,
          })),
        );
      return {
        cardName: matchingCard.name,
        groups: groups.filter(
          (group, position, all) =>
            all.findIndex((other) => other.name.toLowerCase() === group.name.toLowerCase()) === position,
        ),
      };
    };

    lookupCardGroups()
      .then((result) => {
        if (!cancelled) {
          setCardGroups(result);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setCardGroups(undefined);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [debouncedCardKey, isCard]);

  useEffect(() => {
    if (!isTemplate) {
      return;
    }
    const query = debouncedQuery.trim();
    if (!query) {
      setQueryError(null);
      setValidQuery(null);
      return;
    }
    let cancelled = false;
    cachedTemplateReplacements({ id: 0, name: '', scryfallQuery: query, scryfallApi: null }, 0)
      .then((page) => {
        if (cancelled) {
          return;
        }
        if ((page.count ?? page.results.length) > 0) {
          setValidQuery(query);
          setQueryError(null);
        } else {
          setValidQuery(null);
          setQueryError('This Scryfall query does not match any card.');
        }
      })
      .catch((error) => {
        if (cancelled) {
          return;
        }
        setValidQuery(null);
        setQueryError(error?.details || error?.message || 'Invalid Scryfall query.');
      });
    return () => {
      cancelled = true;
    };
  }, [debouncedQuery, isTemplate]);

  const otherErrors = unhandledErrors(errors, [
    'card',
    'template',
    'scryfallQuery',
    'zoneLocations',
    'quantity',
    'mustBeCommander',
    ...cardOrTemplate.zoneLocations.map((zone) => ZONE_STATE_FIELDS[zone]).filter(Boolean),
  ]);

  const handleZoneChange = (newZoneList: ZoneLocationsEnum[]) => {
    onChange({
      ...cardOrTemplate,
      zoneLocations: newZoneList,
      exileCardState: newZoneList.includes(ZoneLocationsEnum.E) ? cardOrTemplate.exileCardState : '',
      graveyardCardState: newZoneList.includes(ZoneLocationsEnum.G) ? cardOrTemplate.graveyardCardState : '',
      libraryCardState: newZoneList.includes(ZoneLocationsEnum.L) ? cardOrTemplate.libraryCardState : '',
      battlefieldCardState: newZoneList.includes(ZoneLocationsEnum.B) ? cardOrTemplate.battlefieldCardState : '',
    });
  };

  const handleTemplateInputChange = (value: string) => {
    setTemplateInput(value);
    onChange({ ...cardOrTemplate, template: value });
  };

  const handleCardInputChange = (value: string) => {
    setNameInput(value);
    onChange({ ...cardOrTemplate, card: value });
    if (value !== selectedCardName) {
      setSelectedCardName('');
    }
  };

  const handleCardSelect = (value: string) => {
    setSelectedCardName(value);
  };

  return (
    <div
      role="group"
      aria-label={`${template ? 'Template' : 'Card'} ${index + 1}`}
      className="submission-panel space-y-3 [--reveal-gap:--spacing(3)]"
    >
      <ErrorMessage list={otherErrors} />
      {template && (
        <>
          <Field label="Template Name" errors={errors?.template} className="field-group">
            {({ id, ...aria }) => (
              <AutocompleteInput
                {...aria}
                value={templateInput}
                onChange={handleTemplateInputChange}
                inputClassName="field-input"
                templateAutocomplete={true}
                inputId={id}
                placeholder="Search for a template (ex: 'Creature with haste') or type in a new one..."
                useValueForInput
                acceptsAnyText
                maxLength={256}
              />
            )}
          </Field>
          <Field label="Scryfall query (optional)" errors={errors?.scryfallQuery} className="field-group">
            {(control) => (
              <>
                <input
                  {...control}
                  className="field-input"
                  value={scryfallQuery}
                  onChange={(e) => onChange({ ...cardOrTemplate, scryfallQuery: normalizeQuotes(e.target.value) })}
                  placeholder="(ex: t:creature)"
                />
                <ScryfallQueryHelp />
              </>
            )}
          </Field>
          <ErrorMessage>{scryfallQuery.trim() && queryError}</ErrorMessage>
          <Reveal>
            {scryfallQuery.trim() && validQuery === debouncedQuery.trim() && templateForPreview && (
              <Swap id={validQuery}>
                <div className="flex justify-center pt-2">
                  <div className="w-64 max-w-full">
                    <TemplateCard template={templateForPreview} />
                  </div>
                </div>
              </Swap>
            )}
          </Reveal>
        </>
      )}

      {card && (
        <>
          <Field label="Card Name" errors={errors?.card} className="field-group">
            {({ id, ...aria }) => (
              <AutocompleteInput
                {...aria}
                value={nameInput}
                onChange={handleCardInputChange}
                onSelect={handleCardSelect}
                inputClassName="field-input"
                cardAutocomplete={true}
                inputId={id}
                placeholder="Search for a card..."
                useValueForInput
                acceptsAnyText
                maxLength={256}
              />
            )}
          </Field>
          <Reveal>
            {previewCard && (
              <Swap key="preview" id={previewCard.id}>
                <div className="flex justify-center pt-2">
                  <div className="w-64 max-w-full">
                    <CardImage card={previewCard} />
                  </div>
                </div>
              </Swap>
            )}
            {onReplaceWithTemplate && cardGroups && cardGroups.groups.length > 0 && (
              <Swap key="groups" id={cardGroups.cardName} className="-mb-3">
                <Alert
                  announced
                  type="info"
                  icon="template"
                  title="This card is part of a generic card replacement list"
                >
                  <p>
                    {cardGroups.cardName} is part of{' '}
                    {cardGroups.groups.length > 1
                      ? 'these generic card replacement lists'
                      : 'a generic card replacement list'}
                    . If your combo works with any card of the list, submitting the list instead of the specific card
                    makes the combo cover all of them. Do you want to submit this combo with{' '}
                    {cardGroups.groups.length > 1 ? 'one of these' : 'it'} instead?
                  </p>
                  <div className="flex flex-wrap gap-2 pt-2">
                    {cardGroups.groups.map((cardGroup) => {
                      const alreadySubmitted = isSubmittedTemplate(cardGroup.name, submittedTemplateNames);
                      return (
                        <button
                          key={cardGroup.key}
                          className="flex items-center gap-2 rounded-xl border-[1.5px] border-primary bg-white px-3 py-1 text-sm font-semibold text-link transition-colors hover:border-link hover:bg-primary/15 disabled:cursor-not-allowed disabled:border-gray-300 disabled:text-gray-400 disabled:hover:bg-white dark:bg-white/5 dark:text-primary dark:hover:border-primary dark:hover:bg-primary/15 dark:disabled:hover:bg-white/5 dark:disabled:border-gray-600 dark:disabled:text-gray-500"
                          onClick={() => onReplaceWithTemplate(cardGroup)}
                          disabled={alreadySubmitted}
                          title={
                            alreadySubmitted
                              ? 'This generic card is already part of this combo'
                              : 'Replace this card with the generic card replacement list'
                          }
                        >
                          <Icon name={alreadySubmitted ? 'check' : 'template'} /> {cardGroup.name}
                        </button>
                      );
                    })}
                  </div>
                </Alert>
              </Swap>
            )}
            {freeCastingCard && (
              <Swap key="free-casting" id={freeCastingCard} className="-mb-3">
                <Alert
                  announced
                  type="warning"
                  icon="triangleExclamation"
                  title="This card is not accepted as a source of mana"
                >
                  <p>
                    This combo might be denied because it uses {freeCastingCard}, a card that is not accepted in
                    submissions when used as an alternative to having infinite mana. It is still accepted when it
                    matters for something else, such as its mana cost or its mana value.
                  </p>
                </Alert>
              </Swap>
            )}
          </Reveal>
        </>
      )}

      <button className="submission-remove" onClick={onDelete} title="Remove card from combo">
        <Icon name="cross" />
      </button>
      <Field label="Zone(s)" errors={errors?.zoneLocations} className="field-group">
        {(control) => <ZoneSelect {...control} value={cardOrTemplate.zoneLocations} onChange={handleZoneChange} />}
      </Field>

      <Reveal>
        {cardOrTemplate.zoneLocations.includes(ZoneLocationsEnum.E) && (
          <Field key="exile" label="Exile State (optional)" errors={errors?.exileCardState}>
            {(control) => (
              <input
                {...control}
                className="field-input"
                value={cardOrTemplate.exileCardState}
                onChange={(e) => onChange({ ...cardOrTemplate, exileCardState: normalizeQuotes(e.target.value) })}
                placeholder="Exile state (ex: Exiled by...)"
              />
            )}
          </Field>
        )}

        {cardOrTemplate.zoneLocations.includes(ZoneLocationsEnum.G) && (
          <Field key="graveyard" label="Graveyard State (optional)" errors={errors?.graveyardCardState}>
            {(control) => (
              <input
                {...control}
                className="field-input"
                value={cardOrTemplate.graveyardCardState}
                onChange={(e) => onChange({ ...cardOrTemplate, graveyardCardState: normalizeQuotes(e.target.value) })}
                placeholder="Graveyard state (ex: Entered the graveyard this turn)"
              />
            )}
          </Field>
        )}

        {cardOrTemplate.zoneLocations.includes(ZoneLocationsEnum.L) && (
          <Field key="library" label="Library State (optional)" errors={errors?.libraryCardState}>
            {(control) => (
              <input
                {...control}
                className="field-input"
                value={cardOrTemplate.libraryCardState}
                onChange={(e) => onChange({ ...cardOrTemplate, libraryCardState: normalizeQuotes(e.target.value) })}
                placeholder="Library state (ex: On the top of your library)"
              />
            )}
          </Field>
        )}

        {cardOrTemplate.zoneLocations.includes(ZoneLocationsEnum.B) && (
          <Field key="battlefield" label="Battlefield State (optional)" errors={errors?.battlefieldCardState}>
            {(control) => (
              <input
                {...control}
                className="field-input"
                value={cardOrTemplate.battlefieldCardState}
                onChange={(e) => onChange({ ...cardOrTemplate, battlefieldCardState: normalizeQuotes(e.target.value) })}
                placeholder="Battlefield state (ex: Untapped)"
              />
            )}
          </Field>
        )}
      </Reveal>

      <ErrorMessage list={errors?.quantity} />
      <ErrorMessage list={errors?.mustBeCommander} />
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3 border-t border-gray-200 pt-4 dark:border-gray-700">
        <div className="flex items-center gap-2">
          <label
            className="cursor-pointer select-none font-bold"
            htmlFor={`quantity-input-${template ? 't' : 'c'}-${index}`}
          >
            Quantity
          </label>
          <input
            className="field-input w-16! cursor-pointer px-2! py-1! text-center"
            type="number"
            value={cardOrTemplate.quantity ?? 1}
            id={`quantity-input-${template ? 't' : 'c'}-${index}`}
            min="1"
            max="10"
            onChange={(e) => onChange({ ...cardOrTemplate, quantity: parseInt(e.target.value) || 1 })}
          />
        </div>

        <label
          className="flex cursor-pointer select-none items-center gap-2 font-bold"
          htmlFor={`commander-checkbox-${template ? 't' : 'c'}-${index}`}
        >
          <Checkbox
            id={`commander-checkbox-${template ? 't' : 'c'}-${index}`}
            checked={!!cardOrTemplate.mustBeCommander}
            onChange={(mustBeCommander) => onChange({ ...cardOrTemplate, mustBeCommander })}
          />
          Must be commander?
        </label>
      </div>
    </div>
  );
};

export default CardSubmission;
