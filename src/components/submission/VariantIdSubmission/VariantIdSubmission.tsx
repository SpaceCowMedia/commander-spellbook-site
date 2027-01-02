import { useEffect, useState } from 'react';
import Icon from 'components/ui/Icon/Icon';
import ComboResult from 'components/search/ComboResult/ComboResult';
import { Variant, VariantInVariantUpdateSuggestionRequest, VariantsApi } from '@space-cow-media/spellbook-client';
import { apiConfiguration } from 'services/api.service';
import { useDebounce } from 'use-debounce';
import Swap from 'components/layout/Swap/Swap';
import ErrorMessage, { unhandledErrors } from 'components/submission/ErrorMessage/ErrorMessage';
import { ComboSubmissionErrorType } from 'lib/submission/submissions';
import normalizeQuotes from 'lib/text/normalizeQuotes';

interface Props {
  variant: VariantInVariantUpdateSuggestionRequest;
  onChange: (_variant: VariantInVariantUpdateSuggestionRequest) => void;
  onDelete: () => void;
  index: number;
  errors?: ComboSubmissionErrorType;
}

const VariantIdSubmission = ({ variant, onChange, index, onDelete, errors }: Props) => {
  const [variantIdInput, setVariantIdInput] = useState(variant?.variant || '');
  const [issueInput, setIssueInput] = useState(variant?.issue || '');
  const [previewCombo, setPreviewCombo] = useState<Variant | undefined>(undefined);
  const [debouncedId] = useDebounce(variantIdInput, 500);

  useEffect(() => {
    const id = debouncedId.trim();
    if (!id) {
      setPreviewCombo(undefined);
      return;
    }
    let cancelled = false;
    const variantsApi = new VariantsApi(apiConfiguration());
    variantsApi
      .variantsRetrieve({ id })
      .then((result) => {
        if (!cancelled) {
          setPreviewCombo(result);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setPreviewCombo(undefined);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [debouncedId]);

  const handleIdInputChange = (rawValue: string) => {
    let value = normalizeQuotes(rawValue);
    try {
      const url = new URL(value);
      if (url.protocol == window.location.protocol && url.hostname === window.location.hostname) {
        // If the URL is a valid one, we can extract the ID from it
        // and use it as the variant ID
        value = url.pathname.split('/')[2];
      }
    } catch {
      // If the URL is invalid, we can just use the input as is
      // and let the API handle it
      // as a string
    }
    setVariantIdInput(value.trim());
    onChange({ ...variant, variant: value });
  };

  const handleIssueInputChange = (rawValue: string) => {
    const value = normalizeQuotes(rawValue);
    setIssueInput(value);
    onChange({ ...variant, issue: value });
  };

  return (
    <div className="submission-panel space-y-3 [--reveal-gap:--spacing(3)]">
      <ErrorMessage list={unhandledErrors(errors, ['variant', 'issue'])} />
      <div className="field-group">
        <label className="field-label">Combo</label>
        <ErrorMessage list={errors?.variant} />
        <input
          id={`variant-id-${index}`}
          type="text"
          value={variantIdInput}
          onChange={(e) => handleIdInputChange(e.target.value)}
          placeholder="Variant ID"
          className="field-input"
        />
        <Swap id={previewCombo?.id}>
          {previewCombo && (
            <div className="flex justify-center pt-3">
              <ComboResult combo={previewCombo} hideVariants />
            </div>
          )}
        </Swap>
      </div>
      <button className="submission-remove" onClick={onDelete} title="Remove combo from submission">
        <Icon name="cross" />
      </button>
      <div className="field-group">
        <label className="field-label">Variant specific issue</label>
        <ErrorMessage list={errors?.issue} />
        <input
          id={`variant-issue-${index}`}
          type="text"
          value={issueInput}
          onChange={(e) => handleIssueInputChange(e.target.value)}
          placeholder="Describe the issue"
          className="field-input"
        />
      </div>
    </div>
  );
};

export default VariantIdSubmission;
