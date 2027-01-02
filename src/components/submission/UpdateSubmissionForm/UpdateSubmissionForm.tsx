import React, { useEffect, useState } from 'react';
import ArtCircle from 'components/card/ArtCircle/ArtCircle';
import { useRouter } from 'next/router';
import LoadingLabel from 'components/layout/LoadingLabel/LoadingLabel';
import Reveal from 'components/layout/Reveal/Reveal';
import Swap from 'components/layout/Swap/Swap';
import ErrorMessage, { itemErrors, listLevelErrors } from 'components/submission/ErrorMessage/ErrorMessage';
import { ComboSubmissionErrorType } from 'lib/submission/submissions';
import normalizeQuotes from 'lib/text/normalizeQuotes';
import ExternalLink from 'components/layout/ExternalLink/ExternalLink';
import Link from 'next/link';
import {
  KindEnum,
  ResponseError,
  VariantInVariantUpdateSuggestionRequest,
  VariantUpdateSuggestion,
  VariantUpdateSuggestionRequest,
  VariantUpdateSuggestionsApi,
} from '@space-cow-media/spellbook-client';
import { apiConfiguration } from 'services/api.service';
import VariantIdSubmission from 'components/submission/VariantIdSubmission/VariantIdSubmission';
import { useDebounce } from 'use-debounce';
import Icon from 'components/ui/Icon/Icon';
import StyledSelect from 'components/ui/StyledSelect/StyledSelect';
import SectionHeading from 'components/submission/SectionHeading/SectionHeading';
import { formatDuration, httpErrorMessage, retryAfterSeconds } from 'lib/http/httpErrors';
import useRowKeys from 'lib/react/useRowKeys';

const VALIDATION_INTERVAL_MS = 5000;
const VALIDATION_MAX_RETRIES = 3;

interface Props {
  submission?: VariantUpdateSuggestion;
  comboId?: string;
}

const UpdateSubmissionForm: React.FC<Props> = ({ submission, comboId }) => {
  const backupKey = submission ? `submission-${submission.id}` : comboId ? `combo-${comboId}` : '';
  const router = useRouter();
  const [suggestionRequestBackup, setSuggestionRequestBackup] = useState<
    Record<string, VariantUpdateSuggestionRequest> | undefined
  >(undefined);
  const [suggestionRequest, setSuggestionRequest] = useDebounce<VariantUpdateSuggestionRequest | undefined>(
    undefined,
    VALIDATION_INTERVAL_MS,
  );
  const [variants, setVariants] = useState<VariantInVariantUpdateSuggestionRequest[]>(() =>
    (submission?.variants ?? []).concat(comboId ? [{ variant: comboId, issue: '' }] : []),
  );
  const variantKeys = useRowKeys(variants.length);
  const [kind, setKind] = useState<KindEnum>(() => submission?.kind ?? KindEnum.Nw);
  const [comment, setComment] = useState(() => submission?.comment ?? '');
  const [issue, setIssue] = useState(() => submission?.issue ?? '');
  const [solution, setSolution] = useState(() => submission?.solution ?? '');
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [errorObj, setErrorObj] = useState<ComboSubmissionErrorType>();

  useEffect(() => {
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (submitting) {
        e.preventDefault();
      } else if ((issue || solution || comment) && !success) {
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
    const backup: Record<string, VariantUpdateSuggestionRequest> = JSON.parse(
      localStorage.getItem('updateSuggestionBackup') || '{}',
    );
    setSuggestionRequestBackup(backup);
    if (backup[backupKey]) {
      const shouldRestore = window.confirm(
        'We found an unsent update suggestion in your browser. Would you like to restore it?',
      );
      if (shouldRestore) {
        const backupRequest = backup[backupKey];
        setVariants(backupRequest.variants ?? []);
        variantKeys.reset(backupRequest.variants?.length ?? 0);
        setKind(backupRequest.kind);
        setComment(backupRequest.comment ?? '');
        setIssue(backupRequest.issue);
        setSolution(backupRequest.solution ?? '');
        setSuggestionRequest(backupRequest);
      } else {
        const { [backupKey]: _, ...rest } = backup;
        setSuggestionRequestBackup(rest);
      }
    }
  }, []);

  const configuration = apiConfiguration();
  const updateSuggestionsApi = new VariantUpdateSuggestionsApi(configuration);

  useEffect(() => {
    if (!suggestionRequest) {
      return;
    }
    let cancelled = false;
    let retryTimer: ReturnType<typeof setTimeout> | undefined;
    let attempts = 0;

    const runValidation = () => {
      attempts += 1;
      const validationRequest = submission
        ? updateSuggestionsApi.variantUpdateSuggestionsValidateUpdate({
            id: submission.id,
            variantUpdateSuggestionRequest: suggestionRequest,
          })
        : updateSuggestionsApi.variantUpdateSuggestionsValidateCreate({
            variantUpdateSuggestionRequest: suggestionRequest,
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
    localStorage.setItem('updateSuggestionBackup', JSON.stringify(suggestionRequestBackup));
  }, [suggestionRequestBackup]);

  useEffect(() => {
    if (submitting || success) {
      if (suggestionRequest) {
        setSuggestionRequest(undefined);
      }
      return;
    }
    setSuggestionRequest({
      kind: kind,
      variants: variants,
      issue: issue,
      solution: solution ?? undefined,
      comment: comment ?? undefined,
    });
  }, [kind, variants, issue, solution, comment]);

  const handleAddVariant = () => {
    setVariants((prev) => [
      ...prev,
      {
        variant: '',
        issue: '',
      },
    ]);
    variantKeys.add();
  };

  const handleVariantChange = (variant: VariantInVariantUpdateSuggestionRequest, index: number) => {
    setVariants([...variants.slice(0, index), variant, ...variants.slice(index + 1)]);
  };

  const handleDeleteVariant = (index: number) => {
    setVariants([...variants.slice(0, index), ...variants.slice(index + 1)]);
    variantKeys.remove(index);
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    setErrorObj(undefined);
    try {
      if (submission) {
        await updateSuggestionsApi.variantUpdateSuggestionsUpdate({
          id: submission.id,
          variantUpdateSuggestionRequest: {
            kind: kind,
            variants: variants,
            issue: issue,
            solution: solution ?? undefined,
            comment: comment ?? undefined,
          },
        });
      } else {
        await updateSuggestionsApi.variantUpdateSuggestionsCreate({
          variantUpdateSuggestionRequest: {
            kind: kind,
            variants: variants,
            issue: issue,
            solution: solution ?? undefined,
            comment: comment ?? undefined,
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
          detail: 'You need to be logged in to submit an update suggestion.',
        } as ComboSubmissionErrorType);
      } else {
        setErrorObj({
          statusCode: status,
          detail: httpErrorMessage(status, retryAfterSeconds(err.response, VALIDATION_INTERVAL_MS / 1000)),
        } as ComboSubmissionErrorType);
      }
    }
  };

  return (
    <div className="static-page">
      <ArtCircle cardName="Arcane Teachings" className="m-auto md:block hidden" />
      <Swap id={success ? 'thanks' : 'form'}>
        {success ? (
          <>
            <h1 className="heading-title">Thanks for submitting an update suggestion!</h1>
            <div className="flex justify-center">
              <button className="button" onClick={() => router.reload()}>
                Submit another update
              </button>
              <Link href="/my-update-submissions">
                <button className="button">View my update submissions</button>
              </Link>
            </div>
          </>
        ) : (
          <>
            <h1 className="heading-title">{submission ? 'Update Combo Update Submission' : 'Submit an Update'}</h1>
            <p className="heading-subtitle mb-10">
              Before {submission && 're-'}submitting an update, please read through our{' '}
              <ExternalLink href="https://discord.com/channels/673601282946236417/1267907655683280952">
                FAQs
              </ExternalLink>
            </p>

            <ErrorMessage>{errorObj?.detail}</ErrorMessage>
            <ErrorMessage list={errorObj?.nonFieldErrors} />

            <section className="submission-section">
              <SectionHeading icon="tags" title="Update Kind" />
              <ErrorMessage list={errorObj?.kind} />
              <StyledSelect
                id="update-kind"
                label="Update Kind"
                selectBackgroundClassName="rounded-lg! border border-gray-300 transition-[border-color,box-shadow] *:rounded-lg *:outline-none focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/30 dark:border-gray-600"
                value={kind}
                options={[
                  { value: KindEnum.Nw, label: `Combo${variants.length != 1 ? 's' : ''} Not Working` },
                  { value: KindEnum.Ii, label: 'Incorrect Information' },
                  { value: KindEnum.Se, label: 'Spelling/Grammar Error' },
                  { value: KindEnum.Wc, label: 'Wrong Card' },
                  { value: KindEnum.Vg, label: 'Variant Grouping' },
                  { value: KindEnum.Bc, label: 'Bracket Classification' },
                  { value: KindEnum.O, label: 'Other' },
                ]}
                onChange={(kind) => setKind(kind as KindEnum)}
              />
              <Reveal>
                {kind === KindEnum.Bc && (
                  <p id="bracket-guide-hint" className="mt-2">
                    Before asking for another bracket, please read{' '}
                    <Link href="/brackets/" target="_blank">
                      how we classify brackets
                    </Link>
                    .
                  </p>
                )}
              </Reveal>
            </section>

            <section className="submission-section">
              <SectionHeading icon="hashtag" title="Combos displaying the issue(s)" count={variants.length} />
              <ErrorMessage list={listLevelErrors(errorObj?.variants)} />
              <div className="flex flex-col">
                <Reveal>
                  {variants.map((variant, index) => (
                    <VariantIdSubmission
                      variant={variant}
                      onDelete={() => handleDeleteVariant(index)}
                      onChange={(variant) => handleVariantChange(variant, index)}
                      index={index}
                      errors={itemErrors(errorObj?.variants, index)}
                      key={variantKeys.keys[index]}
                    />
                  ))}
                </Reveal>
              </div>
              <button className="add-button" onClick={handleAddVariant}>
                <Icon name="plus" /> Add Combo
              </button>
            </section>

            <section className="submission-section">
              <SectionHeading icon="circleExclamation" title="Describe the problem" />
              <ErrorMessage list={errorObj?.issue} />
              <textarea
                className="field-input min-h-24 resize-y"
                placeholder="e.g. The combo doesn't work because..."
                value={issue}
                onChange={(e) => setIssue(normalizeQuotes(e.target.value))}
              />
            </section>

            <section className="submission-section">
              <SectionHeading icon="lightbulb" title="Propose a possible solution (optional)" />
              <ErrorMessage list={errorObj?.solution} />
              <textarea
                className="field-input min-h-24 resize-y"
                placeholder="e.g. You can fix the combo by..."
                value={solution}
                onChange={(e) => setSolution(normalizeQuotes(e.target.value))}
              />
            </section>

            <section className="submission-section">
              <SectionHeading icon="comments" title="Comments (optional)" />
              <ErrorMessage list={errorObj?.comment} />
              <textarea
                className="field-input min-h-24 resize-y"
                placeholder="Notes useful for editors that review your submission"
                value={comment}
                onChange={(e) => setComment(normalizeQuotes(e.target.value))}
                maxLength={1024}
              />
            </section>

            <div className="flex justify-center pt-2">
              <button disabled={submitting} className="submit-button" onClick={handleSubmit}>
                <LoadingLabel loading={submitting}>{submission ? 'Re-submit Update' : 'Submit Update'}</LoadingLabel>
              </button>
            </div>

            <ErrorMessage>{errorObj?.detail}</ErrorMessage>
            <ErrorMessage list={errorObj?.nonFieldErrors} />
            <ErrorMessage>
              {errorObj &&
                !errorObj.nonFieldErrors &&
                !errorObj.detail &&
                'There were errors in your submission. Please fix the mistakes outlined above and resubmit.'}
            </ErrorMessage>
          </>
        )}
      </Swap>
    </div>
  );
};

export default UpdateSubmissionForm;
