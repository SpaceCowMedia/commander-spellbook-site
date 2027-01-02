import styles from './fadingImage.module.scss';
import React, { useLayoutEffect, useRef, useState } from 'react';
import classNames from 'lib/react/classNames';

/* An image that fades in once it loads, unless it is there from the start or asked to load eagerly. */
const FadingImage: React.FC<React.ComponentProps<'img'>> = ({ className, onLoad, onError, ...image }) => {
  const ref = useRef<HTMLImageElement>(null);
  const [waiting, setWaiting] = useState(false);

  useLayoutEffect(() => {
    setWaiting(image.loading !== 'eager' && !ref.current?.complete);
  }, [image.src]);

  return (
    <img
      {...image}
      ref={ref}
      className={classNames(styles.image, waiting && styles.waiting, className)}
      onLoad={(event) => {
        setWaiting(false);
        onLoad?.(event);
      }}
      onError={(event) => {
        setWaiting(false);
        onError?.(event);
      }}
    />
  );
};

export default FadingImage;
