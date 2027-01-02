import React, { useEffect, useRef, useState } from 'react';
import styles from './errorBase.module.scss';
import Link from 'next/link';
import classNames from 'lib/react/classNames';

interface Props {
  children?: React.ReactNode;
  /* Sets the background image, which fades in once it loads. */
  artClassName?: string;
  mainMessage: string;
  subMessage?: string;
  /* Until the art and the message below the title are picked, only the room the message takes is there. */
  picked?: boolean;
}

const ErrorBase: React.FC<Props> = ({ children, artClassName, mainMessage, subMessage, picked = true }) => {
  const art = useRef<HTMLDivElement>(null);
  const [artLoaded, setArtLoaded] = useState(false);

  useEffect(() => {
    if (!picked || !art.current) {
      return;
    }
    const image = new Image();
    image.onload = () => setArtLoaded(true);
    image.src = getComputedStyle(art.current).backgroundImage.replace(/^url\(["']?(.*?)["']?\)$/, '$1');
  }, [picked]);

  return (
    <div className="relative -mb-48 text-white w-full bg-dark">
      <div ref={art} className={classNames(styles.art, artLoaded && styles.loaded, artClassName)} />
      <div className="relative bg-dark/75 w-full h-screen flex flex-col items-center justify-center text-center pb-16">
        <h1 className={`heading-title ${styles.heroTitle}`}>{mainMessage}</h1>
        <h2 key={String(picked)} className={classNames(styles.heroSubtitle, !picked && 'invisible')}>
          {subMessage}
        </h2>
        {children}
        <Link href="/" className={`button ${styles.button}`}>
          Go to Home Page
        </Link>
      </div>
    </div>
  );
};

export default ErrorBase;
