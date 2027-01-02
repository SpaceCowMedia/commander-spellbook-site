import styles from './cardGroup.module.scss';
import React, { useRef, useState } from 'react';
import Swap from 'components/layout/Swap/Swap';
import CardImage from 'components/card/CardImage/CardImage';
import TemplateCard from 'components/card/TemplateCard/TemplateCard';
import { CardInVariant, TemplateInVariant } from '@space-cow-media/spellbook-client';

interface Props {
  cards: CardInVariant[];
  templates: TemplateInVariant[];
  className?: string;
}

const MAX_DOTS = 8;

const CardGroup: React.FC<Props> = ({ cards, templates, className }) => {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const [activeIndex, setActiveIndex] = useState(0);

  const items = (cards as (CardInVariant | TemplateInVariant)[])
    .concat(templates)
    .flatMap((c) => Array<CardInVariant | TemplateInVariant>(c.quantity).fill(c));

  // Items all have the same width, so scroll position maps linearly onto the item index.
  const scrollStep = (element: HTMLDivElement) =>
    items.length > 1 ? (element.scrollWidth - element.clientWidth) / (items.length - 1) : 0;

  const handleScroll = () => {
    const element = scrollerRef.current;
    if (element === null) {
      return;
    }
    const step = scrollStep(element);
    setActiveIndex(step > 0 ? Math.round(element.scrollLeft / step) : 0);
  };

  const scrollToIndex = (index: number) => {
    const element = scrollerRef.current;
    if (element === null) {
      return;
    }
    element.scrollTo({ left: scrollStep(element) * index, behavior: 'smooth' });
  };

  return (
    <div className={className ?? ''}>
      <div
        ref={scrollerRef}
        onScroll={handleScroll}
        className={`${styles.cardImages} flex ${cards.length + templates.length < 4 ? 'md:justify-center' : ''}`}
      >
        {items.map((card, index) => (
          <div key={`oracle-card-image-${index}`} className={styles.cardImgWrapper}>
            {'template' in card && <TemplateCard template={card} edible />}
            {'card' in card && <CardImage card={card.card} usedFace={card.usedFace} edible />}
          </div>
        ))}
      </div>
      {items.length > 1 && (
        <div className={styles.dots}>
          {items.length <= MAX_DOTS ? (
            items.map((_, index) => (
              <button
                key={`card-image-dot-${index}`}
                type="button"
                aria-label={`Show card ${index + 1}`}
                aria-current={index === activeIndex}
                className={`${styles.dot} ${index === activeIndex ? styles.activeDot : ''}`}
                onClick={() => scrollToIndex(index)}
              />
            ))
          ) : (
            <span className={styles.counter}>
              <Swap inline id={activeIndex}>
                {activeIndex + 1}
              </Swap>{' '}
              / {items.length}
            </span>
          )}
        </div>
      )}
    </div>
  );
};

export default CardGroup;
