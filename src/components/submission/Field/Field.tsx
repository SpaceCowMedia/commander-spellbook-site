import React, { useId } from 'react';
import ErrorMessage, { errorLines } from 'components/submission/ErrorMessage/ErrorMessage';
import SectionHeading from 'components/submission/SectionHeading/SectionHeading';
import { SpellbookIcon } from 'components/ui/Icon/Icon';
import { ErrorDetail } from 'lib/submission/submissions';

/* What ties a control to its label and to the errors above it. */
export interface FieldControl {
  id: string;
  'aria-invalid': boolean;
  'aria-describedby'?: string;
}

interface Props {
  label: string;
  /* Makes it a section of the form, headed by its label. */
  icon?: SpellbookIcon;
  errors?: ErrorDetail;
  id?: string;
  className?: string;
  children: (control: FieldControl) => React.ReactNode;
}

const Field: React.FC<Props> = ({ label, icon, errors, id: givenId, className, children }) => {
  const ownId = useId();
  const id = givenId ?? ownId;
  const errorsId = `${id}-errors`;
  const invalid = errorLines(errors).length > 0;
  const content = (
    <>
      <ErrorMessage id={errorsId} list={errors} />
      {children({ id, 'aria-invalid': invalid, 'aria-describedby': invalid ? errorsId : undefined })}
    </>
  );

  return icon ? (
    <section className="submission-section">
      <SectionHeading icon={icon} title={label} htmlFor={id} />
      {content}
    </section>
  ) : (
    <div className={className}>
      <label className="field-label" htmlFor={id}>
        {label}
      </label>
      {content}
    </div>
  );
};

export default Field;
