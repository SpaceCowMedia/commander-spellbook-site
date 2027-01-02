import React from 'react';

interface Props extends React.DetailedHTMLProps<React.AnchorHTMLAttributes<HTMLAnchorElement>, HTMLAnchorElement> {
  disabled?: boolean;
  children?: React.ReactNode;
}

const ExternalLink: React.FC<Props> = ({ disabled, href, children, ...attributes }) => (
  // eslint-disable-next-line no-restricted-syntax
  <a
    {...attributes}
    {...(disabled ? { role: 'link', 'aria-disabled': true } : { href })}
    target="_blank"
    rel="noopener noreferrer"
  >
    {children}
  </a>
);

export default ExternalLink;
