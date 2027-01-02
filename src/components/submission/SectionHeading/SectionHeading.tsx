import React from 'react';
import Swap from 'components/layout/Swap/Swap';
import Icon, { SpellbookIcon } from 'components/ui/Icon/Icon';

interface Props {
  icon: SpellbookIcon;
  title: string;
  count?: number;
  /* The one control it names. */
  htmlFor?: string;
}

const SectionHeading: React.FC<Props> = ({ icon, title, count, htmlFor }) => (
  <h2 className="submission-heading">
    <Icon name={icon} className="text-primary" />
    {htmlFor ? <label htmlFor={htmlFor}>{title}</label> : <span>{title}</span>}
    {count !== undefined && (
      <span className="submission-count">
        <Swap inline id={count}>
          {count}
        </Swap>
      </span>
    )}
  </h2>
);

export default SectionHeading;
