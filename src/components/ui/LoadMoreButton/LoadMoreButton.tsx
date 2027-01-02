import React from 'react';
import LoadingLabel from 'components/layout/LoadingLabel/LoadingLabel';
import Reveal from 'components/layout/Reveal/Reveal';

interface Props {
  /* Whether there is anything more to load. */
  available: boolean;
  loading: boolean;
  onClick: () => void;
  title?: string;
  children: string;
}

/* Stays in place while it loads, and closes once there is nothing left to load. */
const LoadMoreButton: React.FC<Props> = ({ available, loading, onClick, title, children }) => (
  <Reveal>
    {available && (
      <button
        type="button"
        className="button"
        title={title}
        aria-busy={loading}
        aria-disabled={loading}
        onClick={() => !loading && onClick()}
      >
        <LoadingLabel loading={loading}>{children}</LoadingLabel>
      </button>
    )}
  </Reveal>
);

export default LoadMoreButton;
