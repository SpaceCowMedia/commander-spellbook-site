import React, { useState } from 'react';
import AutocompleteInput from 'components/search/AutocompleteInput/AutocompleteInput';
import Icon from 'components/ui/Icon/Icon';
import { FeatureProducedInVariantSuggestionRequest } from '@space-cow-media/spellbook-client';
import ErrorMessage, { unhandledErrors } from 'components/submission/ErrorMessage/ErrorMessage';
import Field from 'components/submission/Field/Field';
import { ComboSubmissionErrorType } from 'lib/submission/submissions';

interface Props {
  feature: FeatureProducedInVariantSuggestionRequest;
  onChange: (_feature: FeatureProducedInVariantSuggestionRequest) => void;
  onDelete: () => void;
  index: number;
  errors?: ComboSubmissionErrorType;
}

const FeatureSubmission: React.FC<Props> = ({ feature, onChange, onDelete, index, errors }) => {
  const [featureInput, setFeatureInput] = useState(feature.feature);

  const handleFeatureInputChange = (value: string) => {
    setFeatureInput(value);
    onChange({ feature: value });
  };

  return (
    <div role="group" aria-label={`Feature ${index + 1}`} className="submission-panel">
      <ErrorMessage list={unhandledErrors(errors, ['feature'])} />
      <Field label="Feature Name" errors={errors?.feature}>
        {({ id, ...aria }) => (
          <AutocompleteInput
            {...aria}
            value={featureInput}
            onChange={handleFeatureInputChange}
            inputClassName="field-input"
            resultAutocomplete={true}
            inputId={id}
            placeholder="Search for a feature (ex: 'Infinite mana')..."
            useValueForInput
            acceptsAnyText
            maxLength={256}
          />
        )}
      </Field>
      <button className="submission-remove" onClick={onDelete} title="Remove feature from combo">
        <Icon name="cross" />
      </button>
    </div>
  );
};

export default FeatureSubmission;
