import React, { useEffect, useState } from 'react';
import ArtCircle from 'components/card/ArtCircle/ArtCircle';
import CardSubmission, { CardGroup } from 'components/submission/CardSubmission/CardSubmission';
import TextWithMagicSymbol from 'components/symbols/TextWithMagicSymbol/TextWithMagicSymbol';
import { useRouter } from 'next/router';
import FeatureSubmission from 'components/submission/FeatureSubmission/FeatureSubmission';
import LoadingLabel from 'components/layout/LoadingLabel/LoadingLabel';
import Reveal from 'components/layout/Reveal/Reveal';
import Swap from 'components/layout/Swap/Swap';
import ErrorMessage, { itemErrors, listLevelErrors } from 'components/submission/ErrorMessage/ErrorMessage';
import { ComboSubmissionErrorType } from 'lib/submission/submissions';
import normalizeQuotes from 'lib/text/normalizeQuotes';
import freeCastingCardName from 'lib/submission/freeCastingCardName';
import splitSteps from 'lib/submission/splitSteps';
import { formatDuration, httpErrorMessage, retryAfterSeconds } from 'lib/http/httpErrors';
import Alert from 'components/layout/Alert/Alert';
import ExternalLink from 'components/layout/ExternalLink/ExternalLink';
import Modal from 'components/layout/Modal/Modal';
import Link from 'next/link';
import {
  CardInDeckRequest,
  CardUsedInVariantSuggestionRequest,
  FeatureProducedInVariantSuggestionRequest,
  FindMyCombosApi,
  ResponseError,
  TemplateRequiredInVariantSuggestionRequest,
  Variant,
  VariantSuggestion,
  VariantSuggestionRequest,
  VariantSuggestionsApi,
  VariantsApi,
  ZoneLocationsEnum,
} from '@space-cow-media/spellbook-client';
import { apiConfiguration } from 'services/api.service';
import { useDebounce } from 'use-debounce';
import Checkbox from 'components/ui/Checkbox/Checkbox';
import Icon from 'components/ui/Icon/Icon';
import SectionHeading from 'components/submission/SectionHeading/SectionHeading';
import Field from 'components/submission/Field/Field';
import ComboResult from 'components/search/ComboResult/ComboResult';
import useRowKeys from 'lib/react/useRowKeys';

const VALIDATION_INTERVAL_MS = 3000;
const VALIDATION_MAX_RETRIES = 3;

interface Props {
  submission?: VariantSuggestion;
  variant?: Variant;
  card?: string;
}

const newCard = (card = ''): CardUsedInVariantSuggestionRequest => ({
  card,
  quantity: 1,
  zoneLocations: [],
  battlefieldCardState: '',
  exileCardState: '',
  graveyardCardState: '',
  libraryCardState: '',
  mustBeCommander: false,
});

const CombSubmissionForm: React.FC<Props> = ({ submission, variant, card: prefilledCard }) => {
  const backupKey = submission
    ? `submission-${submission.id}`
    : variant
      ? `variant-${variant.id}`
      : prefilledCard
        ? `card-${prefilledCard}`
        : '';
  const router = useRouter();
  const [suggestionRequestBackup, setSuggestionRequestBackup] = useState<
    Record<string, VariantSuggestionRequest> | undefined
  >(undefined);
  const [suggestionRequest, setSuggestionRequest] = useDebounce<VariantSuggestionRequest | undefined>(
    undefined,
    VALIDATION_INTERVAL_MS,
  );
  const [cards, setCards] = useState<CardUsedInVariantSuggestionRequest[]>(
    () =>
      submission?.uses ??
      variant?.uses.map<CardUsedInVariantSuggestionRequest>((c) => ({
        card: c.card.name,
        quantity: c.quantity,
        zoneLocations: c.zoneLocations as ZoneLocationsEnum[],
        battlefieldCardState: c.battlefieldCardState,
        exileCardState: c.exileCardState,
        graveyardCardState: c.graveyardCardState,
        libraryCardState: c.libraryCardState,
        mustBeCommander: c.mustBeCommander,
      })) ??
      (prefilledCard ? [newCard(prefilledCard)] : []),
  );
  const [templates, setTemplates] = useState<TemplateRequiredInVariantSuggestionRequest[]>(
    () =>
      submission?.requires ??
      variant?.requires.map<TemplateRequiredInVariantSuggestionRequest>((t) => ({
        template: t.template.name,
        scryfallQuery: t.template.scryfallQuery,
        quantity: t.quantity,
        zoneLocations: t.zoneLocations as ZoneLocationsEnum[],
        battlefieldCardState: t.battlefieldCardState,
        exileCardState: t.exileCardState,
        graveyardCardState: t.graveyardCardState,
        libraryCardState: t.libraryCardState,
        mustBeCommander: t.mustBeCommander,
      })) ??
      [],
  );
  const [features, setFeatures] = useState<FeatureProducedInVariantSuggestionRequest[]>(
    () =>
      submission?.produces ??
      variant?.produces.map<FeatureProducedInVariantSuggestionRequest>((f) => ({
        feature: f.feature.name,
      })) ??
      [],
  );
  const [steps, setSteps] = useState<string[]>(
    () => submission?.description.split('\n') ?? variant?.description.split('\n') ?? [],
  );
  const [easyPrerequisites, setEasyPrerequisites] = useState(
    () => submission?.easyPrerequisites ?? variant?.easyPrerequisites ?? '',
  );
  const [notablePrerequisites, setNotablePrerequisites] = useState(
    () => submission?.notablePrerequisites ?? variant?.notablePrerequisites ?? '',
  );
  const [comment, setComment] = useState(() => submission?.comment ?? variant?.notes ?? '');
  const [variantOf, setVariantOf] = useState(() => submission?.variantOf ?? variant?.id);
  const [spoiler, setSpoiler] = useState(() => submission?.spoiler ?? variant?.spoiler ?? false);
  const [manaCost, setManaCost] = useState(() => submission?.manaNeeded ?? variant?.manaNeeded ?? '');
  const cardKeys = useRowKeys(cards.length);
  const templateKeys = useRowKeys(templates.length);
  const featureKeys = useRowKeys(features.length);
  const stepKeys = useRowKeys(steps.length);
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [errorObj, setErrorObj] = useState<ComboSubmissionErrorType>();
  const [variantOfPreview, setVariantOfPreview] = useState<Variant | undefined>(undefined);
  const [includedCombos, setIncludedCombos] = useState<Variant[]>([]);
  // Apart from the combos, so that they stay listed while the modal fades out.
  const [includedCombosOpen, setIncludedCombosOpen] = useState(false);
  const [freeCastingWarning, setFreeCastingWarning] = useState(false);
  const [debouncedVariantOf] = useDebounce(variantOf, 500);

  useEffect(() => {
    const id = debouncedVariantOf?.trim();
    if (!id) {
      setVariantOfPreview(undefined);
      return;
    }
    let cancelled = false;
    const variantsApi = new VariantsApi(apiConfiguration());
    variantsApi
      .variantsRetrieve({ id })
      .then((result) => {
        if (!cancelled) {
          setVariantOfPreview(result);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setVariantOfPreview(undefined);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [debouncedVariantOf]);

  useEffect(() => {
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (submitting) {
        e.preventDefault();
      } else if (
        (cards.length > 0 ||
          templates.length > 0 ||
          features.length > 0 ||
          steps.length > 0 ||
          easyPrerequisites ||
          notablePrerequisites ||
          comment ||
          variantOf ||
          manaCost ||
          spoiler) &&
        !success
      ) {
        e.preventDefault();
      }
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => {
      window.removeEventListener('beforeunload', onBeforeUnload);
    };
  });

  useEffect(() => {
    if (suggestionRequestBackup !== undefined) {
      return;
    }
    const backup: Record<string, VariantSuggestionRequest> = JSON.parse(
      localStorage.getItem('suggestionRequestBackup') || '{}',
    );
    setSuggestionRequestBackup(backup);
    if (backup[backupKey]) {
      console.log(suggestionRequestBackup);
      const shouldRestore = window.confirm(
        'We found an unsent combo submission in your browser. Would you like to restore it?',
      );
      console.log(suggestionRequestBackup);
      if (shouldRestore) {
        const backupRequest = backup[backupKey];
        const restoredSteps = backupRequest.description.split('\n');
        setCards(backupRequest.uses);
        setTemplates(backupRequest.requires);
        setFeatures(backupRequest.produces);
        setSteps(restoredSteps);
        cardKeys.reset(backupRequest.uses.length);
        templateKeys.reset(backupRequest.requires.length);
        featureKeys.reset(backupRequest.produces.length);
        stepKeys.reset(restoredSteps.length);
        setEasyPrerequisites(backupRequest.easyPrerequisites || '');
        setNotablePrerequisites(backupRequest.notablePrerequisites || '');
        setComment(backupRequest.comment || '');
        setVariantOf(backupRequest.variantOf ?? undefined);
        setManaCost(backupRequest.manaNeeded || '');
        setSpoiler(backupRequest.spoiler || false);
        setSuggestionRequest(backupRequest);
      } else {
        const { [backupKey]: _, ...rest } = backup;
        setSuggestionRequestBackup(rest);
      }
    }
  }, []);

  const configuration = apiConfiguration();
  const variantSuggestionsApi = new VariantSuggestionsApi(configuration);
  const findMyCombosApi = new FindMyCombosApi(configuration);

  useEffect(() => {
    if (!suggestionRequest) {
      return;
    }
    let cancelled = false;
    let retryTimer: ReturnType<typeof setTimeout> | undefined;
    let attempts = 0;

    const runValidation = () => {
      attempts += 1;
      const validationRequest = submission?.id
        ? variantSuggestionsApi.variantSuggestionsValidateUpdate({
            id: submission.id,
            variantSuggestionRequest: suggestionRequest,
          })
        : variantSuggestionsApi.variantSuggestionsValidateCreate({
            variantSuggestionRequest: suggestionRequest,
          });
      validationRequest
        .then(() => {
          if (!cancelled) {
            setErrorObj(undefined);
          }
        })
        .catch((err) => {
          if (cancelled || !(err instanceof ResponseError)) {
            return;
          }
          if (err.response.status === 429) {
            const waitSeconds = retryAfterSeconds(err.response, VALIDATION_INTERVAL_MS / 1000);
            if (attempts < VALIDATION_MAX_RETRIES) {
              retryTimer = setTimeout(runValidation, waitSeconds * 1000);
              setErrorObj({
                statusCode: 429,
                detail: `Too many requests were made in a short time. Validation will run again automatically in ${formatDuration(waitSeconds)}.`,
              } as ComboSubmissionErrorType);
            } else {
              setErrorObj({
                statusCode: 429,
                detail: `We could not validate your submission because too many requests were made in a short time. Please wait ${formatDuration(waitSeconds)} and edit any field to try again.`,
              } as ComboSubmissionErrorType);
            }
            return;
          }
          err.response.json().then((errorJson) => {
            if (!cancelled) {
              setErrorObj(errorJson);
            }
          });
        });
    };
    runValidation();

    return () => {
      cancelled = true;
      if (retryTimer) {
        clearTimeout(retryTimer);
      }
    };
  }, [suggestionRequest]);

  useEffect(() => {
    if (suggestionRequestBackup === undefined) {
      return;
    }
    if (suggestionRequest) {
      setSuggestionRequestBackup({
        ...suggestionRequestBackup,
        [backupKey]: suggestionRequest,
      });
    } else if (suggestionRequestBackup) {
      const { [backupKey]: _, ...rest } = suggestionRequestBackup;
      setSuggestionRequestBackup(rest);
    }
  }, [suggestionRequest]);

  useEffect(() => {
    if (suggestionRequestBackup === undefined) {
      return;
    }
    localStorage.setItem('suggestionRequestBackup', JSON.stringify(suggestionRequestBackup));
  }, [suggestionRequestBackup]);

  useEffect(() => {
    if (submitting || success) {
      if (suggestionRequest) {
        setSuggestionRequest(undefined);
      }
      return;
    }
    setSuggestionRequest({
      uses: cards,
      requires: templates,
      produces: features,
      variantOf: variantOf,
      description: steps.join('\n'),
      easyPrerequisites,
      notablePrerequisites,
      manaNeeded: manaCost,
      comment,
      spoiler,
    });
  }, [
    cards,
    templates,
    features,
    steps,
    easyPrerequisites,
    notablePrerequisites,
    manaCost,
    comment,
    variantOf,
    spoiler,
  ]);

  const handleAddCard = () => {
    setCards([...cards, newCard()]);
    cardKeys.add();
  };

  const handleAddTemplate = () => {
    setTemplates([
      ...templates,
      {
        template: '',
        quantity: 1,
        zoneLocations: [],
        battlefieldCardState: '',
        exileCardState: '',
        graveyardCardState: '',
        libraryCardState: '',
        mustBeCommander: false,
      },
    ]);
    templateKeys.add();
  };

  const handleAddFeature = () => {
    setFeatures([
      ...features,
      {
        feature: '',
      },
    ]);
    featureKeys.add();
  };

  const handleAddStep = () => {
    setSteps([...steps, '']);
    stepKeys.add();
  };

  const handleCardChange = (card: CardUsedInVariantSuggestionRequest, index: number) => {
    setCards([...cards.slice(0, index), card, ...cards.slice(index + 1)]);
  };
  const handleTemplateChange = (template: TemplateRequiredInVariantSuggestionRequest, index: number) => {
    setTemplates([...templates.slice(0, index), template, ...templates.slice(index + 1)]);
  };
  const handleFeatureChange = (feature: FeatureProducedInVariantSuggestionRequest, index: number) => {
    setFeatures([...features.slice(0, index), feature, ...features.slice(index + 1)]);
  };
  const handleReplaceCardWithTemplate = (index: number, cardGroup: CardGroup) => {
    const card = cards[index];
    setCards([...cards.slice(0, index), ...cards.slice(index + 1)]);
    setTemplates([
      ...templates,
      {
        template: cardGroup.name,
        quantity: card.quantity,
        zoneLocations: card.zoneLocations,
        battlefieldCardState: card.battlefieldCardState,
        exileCardState: card.exileCardState,
        graveyardCardState: card.graveyardCardState,
        libraryCardState: card.libraryCardState,
        mustBeCommander: card.mustBeCommander,
      },
    ]);
    cardKeys.remove(index);
    templateKeys.add();
  };

  const handleDeleteCard = (index: number) => {
    setCards([...cards.slice(0, index), ...cards.slice(index + 1)]);
    cardKeys.remove(index);
  };
  const handleDeleteTemplate = (index: number) => {
    setTemplates([...templates.slice(0, index), ...templates.slice(index + 1)]);
    templateKeys.remove(index);
  };
  const handleDeleteFeature = (index: number) => {
    setFeatures([...features.slice(0, index), ...features.slice(index + 1)]);
    featureKeys.remove(index);
  };

  const handleDeleteStep = (index: number) => {
    setSteps([...steps.slice(0, index), ...steps.slice(index + 1)]);
    stepKeys.remove(index);
  };

  // A whole description pasted into a step fills it with the first of its steps, and new ones with the others.
  const handlePasteSteps = (event: React.ClipboardEvent<HTMLInputElement>, index: number) => {
    const pasted = splitSteps(event.clipboardData.getData('text'));
    if (pasted.length < 2) {
      return;
    }
    event.preventDefault();
    const { value, selectionStart, selectionEnd } = event.currentTarget;
    pasted[0] = value.slice(0, selectionStart ?? value.length) + pasted[0];
    pasted[pasted.length - 1] += value.slice(selectionEnd ?? value.length);
    setSteps(steps.toSpliced(index, 1, ...pasted));
    pasted.slice(1).forEach((_, added) => stepKeys.add(index + 1 + added));
  };

  const confirmSubmit = async () => {
    setSubmitting(true);
    setErrorObj(undefined);
    try {
      if (submission?.id) {
        await variantSuggestionsApi.variantSuggestionsUpdate({
          id: submission.id,
          variantSuggestionRequest: {
            uses: cards,
            requires: templates,
            produces: features,
            variantOf: variantOf,
            description: steps.join('\n'),
            easyPrerequisites,
            notablePrerequisites,
            manaNeeded: manaCost,
            comment,
            spoiler,
          },
        });
      } else {
        await variantSuggestionsApi.variantSuggestionsCreate({
          variantSuggestionRequest: {
            uses: cards,
            requires: templates,
            produces: features,
            variantOf: variantOf,
            description: steps.join('\n'),
            easyPrerequisites,
            notablePrerequisites,
            manaNeeded: manaCost,
            comment,
            spoiler,
          },
        });
      }
      setSubmitting(false);
      setSuccess(true);
      setSuggestionRequest(undefined);
      setSuggestionRequest.flush();
    } catch (err) {
      setSuccess(false);
      setSubmitting(false);
      if (!(err instanceof ResponseError)) {
        setErrorObj({
          detail: 'Could not reach the server. Please check your connection and try again.',
        } as ComboSubmissionErrorType);
        return;
      }
      const status = err.response.status;
      if (status === 400 && err.response.headers.get('Content-Type')?.includes('application/json')) {
        setErrorObj(await err.response.json());
      } else if (status === 401 || status === 403) {
        setErrorObj({
          statusCode: status,
          detail:
            'You are not authorized to submit combos. Please log in and try again. You can log in on a different tab and come back to this page.' +
            (suggestionRequestBackup && suggestionRequestBackup[backupKey]
              ? ' Your current progress has been saved, so you can restore it after logging in if this tab gets closed.'
              : ''),
        } as ComboSubmissionErrorType);
      } else {
        setErrorObj({
          statusCode: status,
          detail: httpErrorMessage(status, retryAfterSeconds(err.response, VALIDATION_INTERVAL_MS / 1000)),
        } as ComboSubmissionErrorType);
      }
    }
  };

  function cardSubmissionToCardInDeck(card: CardUsedInVariantSuggestionRequest): CardInDeckRequest {
    return {
      card: card.card,
      quantity: card.quantity,
    };
  }

  const checkDuplicatesAndSubmit = async () => {
    setSubmitting(true);
    try {
      const result = await findMyCombosApi.findMyCombosCreate({
        deckRequest: {
          main: cards.map(cardSubmissionToCardInDeck),
        },
      });
      const duplicates = result.results.included;
      if (duplicates.length > 0) {
        // Hand the decision to the user; the modal resumes or abandons the submission.
        setSubmitting(false);
        setIncludedCombos(duplicates);
        setIncludedCombosOpen(true);
      } else {
        await confirmSubmit();
      }
    } catch (err) {
      setSuccess(false);
      setSubmitting(false);
      if (!(err instanceof ResponseError)) {
        setErrorObj({
          detail: 'Could not reach the server. Please check your connection and try again.',
        } as ComboSubmissionErrorType);
        return;
      }
      const status = err.response.status;
      let errorJson: ComboSubmissionErrorType | undefined;
      try {
        errorJson = JSON.parse(await err.response.text());
      } catch {
        errorJson = undefined;
      }
      if (status === 400 && errorJson?.main) {
        // The deck sent to find-my-combos has one card per submitted card, so the errors of `main`
        // are already keyed by the index of the card they belong to, just like the ones of `uses`
        errorJson.uses = errorJson.main;
        setErrorObj(errorJson);
      } else {
        setErrorObj({
          statusCode: status,
          detail: httpErrorMessage(status, retryAfterSeconds(err.response, VALIDATION_INTERVAL_MS / 1000)),
        } as ComboSubmissionErrorType);
      }
    }
  };

  const freeCastingCards = [
    ...new Set(cards.map((card) => freeCastingCardName(card.card)).filter((name) => name !== undefined)),
  ];

  const handleSubmit = async () => {
    if (freeCastingCards.length > 0) {
      setFreeCastingWarning(true);
    } else {
      await checkDuplicatesAndSubmit();
    }
  };

  return (
    <div className="static-page">
      <ArtCircle cardName="Kethis, the Hidden Hand" className="m-auto md:block hidden" />
      <Swap id={success ? 'thanks' : 'form'}>
        {success ? (
          <>
            <h1 className="heading-title">Thanks for submitting a suggestion!</h1>
            <div className="flex justify-center">
              <button className="button" onClick={() => router.reload()}>
                Submit another combo
              </button>
              <Link href="/my-submissions" className="button">
                View my submissions
              </Link>
            </div>
          </>
        ) : (
          <>
            <h1 className="heading-title">{submission?.id ? 'Update Combo Submission' : 'Submit a Combo'}</h1>
            <p className="heading-subtitle mb-10">
              Before {submission?.id && 're-'}submitting a combo, please read through our{' '}
              <ExternalLink href="https://discord.com/channels/673601282946236417/1267907655683280952">
                FAQs
              </ExternalLink>
            </p>

            <ErrorMessage>{errorObj?.detail}</ErrorMessage>
            <ErrorMessage list={errorObj?.nonFieldErrors} />

            <section className="submission-section">
              <SectionHeading icon="listCheck" title="Specific cards used in this combo" count={cards.length} />
              <p className="submission-hint">The exact cards this combo requires to work.</p>
              <ErrorMessage list={listLevelErrors(errorObj?.uses)} />
              <div className="flex flex-col">
                <Reveal>
                  {cards.map((card, index) => (
                    <CardSubmission
                      card={card}
                      onDelete={() => handleDeleteCard(index)}
                      onChange={(card) => handleCardChange(card as CardUsedInVariantSuggestionRequest, index)}
                      onReplaceWithTemplate={(cardGroup) => handleReplaceCardWithTemplate(index, cardGroup)}
                      submittedTemplateNames={templates.map((template) => template.template)}
                      index={index}
                      errors={itemErrors(errorObj?.uses, index)}
                      key={cardKeys.keys[index]}
                    />
                  ))}
                </Reveal>
              </div>
              <button className="add-button" onClick={handleAddCard}>
                <Icon name="plus" /> Add Card
              </button>
            </section>

            <section className="submission-section">
              <SectionHeading icon="template" title="Generic cards this combo requires" count={templates.length} />
              <p className="submission-hint">
                Interchangeable pieces described by a template (e.g. “A creature with haste”) or a Scryfall query.
              </p>
              <ErrorMessage list={listLevelErrors(errorObj?.requires)} />
              <div className="flex flex-col">
                <Reveal>
                  {templates.map((card, index) => (
                    <CardSubmission
                      template={card}
                      onDelete={() => handleDeleteTemplate(index)}
                      onChange={(template) =>
                        handleTemplateChange(template as TemplateRequiredInVariantSuggestionRequest, index)
                      }
                      index={index}
                      errors={itemErrors(errorObj?.requires, index)}
                      key={templateKeys.keys[index]}
                    />
                  ))}
                </Reveal>
              </div>
              <button className="add-button" onClick={handleAddTemplate}>
                <Icon name="plus" /> Add Template
              </button>
            </section>

            <Field icon="coins" label="Mana required (optional)" errors={errorObj?.manaNeeded}>
              {(control) => (
                <div className="flex flex-col gap-2 sm:flex-row">
                  <input
                    {...control}
                    className="field-input flex-1"
                    maxLength={51}
                    placeholder="e.g. {2}{U}{U}"
                    value={manaCost}
                    onChange={(e) => setManaCost(normalizeQuotes(e.target.value))}
                  />
                  <div className="flex flex-1 items-center gap-2 rounded-xl border border-gray-200 bg-gray-100 px-3 py-2 dark:border-gray-700 dark:bg-white/5">
                    <span className="text-sm text-gray-600 dark:text-gray-400">Preview:</span>
                    <TextWithMagicSymbol text={manaCost} />
                  </div>
                </div>
              )}
            </Field>

            <Field icon="check" label="Easily achievable prerequisites (optional)" errors={errorObj?.easyPrerequisites}>
              {(control) => (
                <textarea
                  {...control}
                  className="field-input min-h-24 resize-y"
                  placeholder="e.g. It must be your opponent's turn"
                  value={easyPrerequisites}
                  onChange={(e) => setEasyPrerequisites(normalizeQuotes(e.target.value))}
                />
              )}
            </Field>

            <Field
              icon="circleExclamation"
              label="Notable prerequisites (optional)"
              errors={errorObj?.notablePrerequisites}
            >
              {(control) => (
                <textarea
                  {...control}
                  className="field-input min-h-24 resize-y"
                  placeholder="e.g. You need a way to make an opponent lose life"
                  value={notablePrerequisites}
                  onChange={(e) => setNotablePrerequisites(normalizeQuotes(e.target.value))}
                />
              )}
            </Field>

            <section className="submission-section">
              <SectionHeading icon="listOl" title="Steps to execute combo" count={steps.length} />
              <ErrorMessage list={errorObj?.description} />
              <div className="flex flex-col gap-3 [--reveal-gap:--spacing(3)]">
                <Reveal>
                  {steps.map((step, index) => (
                    <div className="flex items-center gap-3" key={stepKeys.keys[index]}>
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-link text-sm font-bold text-white dark:bg-primary dark:text-dark">
                        <Swap inline id={index}>
                          {index + 1}
                        </Swap>
                      </span>
                      <input
                        aria-label={`Step ${index + 1}`}
                        className="field-input"
                        placeholder="e.g. Cast Splinter Twin on Deceiver Exarch"
                        value={step}
                        onChange={(e) =>
                          setSteps([
                            ...steps.slice(0, index),
                            normalizeQuotes(e.target.value),
                            ...steps.slice(index + 1),
                          ])
                        }
                        onPaste={(event) => handlePasteSteps(event, index)}
                      />
                      <button
                        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-danger text-white transition hover:scale-110"
                        onClick={() => handleDeleteStep(index)}
                        title="Remove step from combo"
                        aria-label={`Remove step ${index + 1} from combo`}
                      >
                        <Icon name="cross" />
                      </button>
                    </div>
                  ))}
                </Reveal>
              </div>
              <button className="add-button mt-3" onClick={handleAddStep}>
                <Icon name="plus" /> Add Step
              </button>
            </section>

            <section className="submission-section">
              <SectionHeading icon="lightbulb" title="Results of this combo" count={features.length} />
              <p className="submission-hint">What the combo produces (e.g. “Infinite mana”, “Win the game”).</p>
              <ErrorMessage list={listLevelErrors(errorObj?.produces)} />
              <div className="flex flex-col">
                <Reveal>
                  {features.map((feature, index) => (
                    <FeatureSubmission
                      feature={feature}
                      onChange={(f) => handleFeatureChange(f, index)}
                      onDelete={() => handleDeleteFeature(index)}
                      index={index}
                      errors={itemErrors(errorObj?.produces, index)}
                      key={featureKeys.keys[index]}
                    />
                  ))}
                </Reveal>
              </div>
              <button className="add-button" onClick={handleAddFeature}>
                <Icon name="plus" /> Add Feature
              </button>
            </section>

            <Reveal>
              {cards.length > 5 && (
                <Alert announced type="warning" icon="triangleExclamation" title="Warning">
                  This combo might be denied because it is over our five-card maximum. These tips will increase the
                  chances of the combo making it onto Commander Spellbook:
                  <ul className="list-disc list-inside">
                    <li>
                      If a card has many replacements in this combo’s color identity, cut it and use the generic card
                      template instead. For example, “A Dragon creature” or “A way to give indestructible” can replace a
                      specific card.
                    </li>
                    <li>
                      Cut any cards that are not required to keep the combo going, even if they are needed to win the
                      game. We don’t need to list Blood Artist or Impact Tremors on every page.”
                    </li>
                  </ul>
                </Alert>
              )}
            </Reveal>

            <Field icon="copy" label="Variant of (optional)" errors={errorObj?.variantOf}>
              {(control) => (
                <>
                  <input
                    {...control}
                    type="text"
                    placeholder='ID of the combo this is a variant of (e.g. "1234-4567")'
                    className="field-input"
                    value={variantOf || ''}
                    onChange={(e) => setVariantOf(normalizeQuotes(e.target.value) || undefined)}
                    maxLength={128}
                  />
                  <Swap id={variantOfPreview?.id}>
                    {variantOfPreview && (
                      <div className="flex justify-center pt-3">
                        <ComboResult combo={variantOfPreview} hideVariants />
                      </div>
                    )}
                  </Swap>
                </>
              )}
            </Field>

            <Field icon="comments" label="Comments (optional)" errors={errorObj?.comment}>
              {(control) => (
                <>
                  <textarea
                    {...control}
                    className="field-input min-h-24 resize-y"
                    placeholder="Notes useful for editors that review your submission"
                    value={comment}
                    onChange={(e) => setComment(normalizeQuotes(e.target.value))}
                    maxLength={1024}
                  />
                  <label className="mt-4 flex w-fit cursor-pointer select-none items-center gap-2 font-bold">
                    <Checkbox checked={spoiler} onChange={setSpoiler} />
                    Mark this combo as spoiler
                  </label>
                </>
              )}
            </Field>

            <div className="flex justify-center pt-2">
              <button disabled={submitting} className="button main title submit-button" onClick={handleSubmit}>
                <LoadingLabel loading={submitting}>{submission?.id ? 'Re-submit Combo' : 'Submit Combo'}</LoadingLabel>
              </button>
            </div>

            <ErrorMessage announced>{errorObj?.detail}</ErrorMessage>
            <ErrorMessage announced list={errorObj?.nonFieldErrors} />
            <ErrorMessage announced>
              {errorObj &&
                !errorObj.nonFieldErrors &&
                !errorObj.detail &&
                'There were errors in your submission. Please fix the mistakes outlined above and resubmit.'}
            </ErrorMessage>

            <Modal
              label="Submit a combo with a card that is not accepted?"
              open={freeCastingWarning}
              onClose={() => setFreeCastingWarning(false)}
              footer={
                <>
                  <button
                    className="button main"
                    onClick={() => {
                      setFreeCastingWarning(false);
                      checkDuplicatesAndSubmit();
                    }}
                  >
                    Yes
                  </button>
                  <button className="button" onClick={() => setFreeCastingWarning(false)}>
                    No
                  </button>
                </>
              }
            >
              <p>
                Your submission appears to contain {freeCastingCards.join(' and ')},{' '}
                {freeCastingCards.length === 1 ? 'a card that is' : 'cards that are'} not accepted in submissions when
                used as an alternative to having infinite mana.
              </p>
              <p style={{ marginTop: '1rem' }}>Would you still like to submit anyway?</p>
            </Modal>

            <Modal
              label="Submit a combo that includes other combos?"
              open={includedCombosOpen}
              onClose={() => setIncludedCombosOpen(false)}
              footer={
                <>
                  <button
                    className="button main"
                    onClick={() => {
                      setIncludedCombosOpen(false);
                      confirmSubmit();
                    }}
                  >
                    Yes
                  </button>
                  <button className="button" onClick={() => setIncludedCombosOpen(false)}>
                    No
                  </button>
                </>
              }
            >
              <p>
                This combo appears to include {includedCombos.length} other combo
                {includedCombos.length > 1 ? 's' : ''} already in the database.
              </p>
              <div style={{ marginTop: '1rem', textAlign: 'justify' }}>
                <h3 className="heading-subtitle">{includedCombos.length > 6 ? 'Some ' : ''}Included Combos</h3>
                {includedCombos.slice(0, 6).map((combo) => (
                  <div className="w-full text-center" key={combo.id}>
                    <Link href={`/combo/${combo.id}`} rel="noopener noreferrer" target="_blank">
                      {combo.uses
                        .map(({ card, quantity }) => `${quantity > 1 ? `${quantity}x ` : ''}${card.name}`)
                        .concat(
                          combo.requires.map(
                            ({ template, quantity }) => `${quantity > 1 ? `${quantity}x ` : ''}${template.name}`,
                          ),
                        )
                        .join(' + ')}
                    </Link>
                  </div>
                ))}
                <p style={{ marginTop: '1rem' }}>
                  Please, make sure that your combo does not contain "payoff" cards and follows{' '}
                  <ExternalLink href="https://discord.com/channels/673601282946236417/1267907655683280952">
                    our guidelines
                  </ExternalLink>
                  . We only accept combos in their simplest form, and without any unnecessary card.
                </p>
                <p>Would you like to submit it anyway?</p>
              </div>
            </Modal>
          </>
        )}
      </Swap>
    </div>
  );
};

export default CombSubmissionForm;
