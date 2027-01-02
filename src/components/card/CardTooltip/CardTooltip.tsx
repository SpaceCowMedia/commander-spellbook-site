import styles from './cardTooltip.module.scss';
import React, { useEffect, useState } from 'react';
import cardBack from 'assets/images/card-back.png';
import Loader from 'components/ui/Loader/Loader';
import HoverPreview from 'components/layout/HoverPreview/HoverPreview';
import Reveal from 'components/layout/Reveal/Reveal';
import SpoilerFog from 'components/card/SpoilerFog/SpoilerFog';
import SpoilerCaption from 'components/card/SpoilerCaption/SpoilerCaption';
import { Card } from '@space-cow-media/spellbook-client';
import { BACK_FACE_INDEX } from 'lib/card/faces';
import { revealAllSpoilers, useSpoilerFogged } from 'lib/card/spoilers';

interface Props {
  card?: Card;
  /* Called when the preview opens without a card, for a trigger that only knows its name. */
  loadCard?: () => Promise<Card | undefined>;
  faceToShow?: number | null;
  images?: string[];
  disableTapPreview?: boolean;
  /* For a trigger wrapping the card's own link, which the preview stands in for on desktop. */
  suppressClick?: boolean;
  children?: React.ReactNode;
}

interface CardImage {
  url: string;
  alt: string;
  isRequested: boolean;
  isLoaded: boolean;
}

function getFaceImages(card: Card, faceToShow?: number | null): { url: string; alt: string }[] {
  if (!card.imageUriFrontNormal) {
    return [];
  }
  const faces = [{ url: card.imageUriFrontNormal, alt: 'Front Image' }];
  if (card.imageUriBackNormal) {
    faces.push({ url: card.imageUriBackNormal, alt: 'Back Image' });
    if (faceToShow === BACK_FACE_INDEX) {
      faces.reverse();
    }
  }
  return faces;
}

const CardTooltip: React.FC<Props> = ({
  card: givenCard,
  loadCard,
  faceToShow,
  images,
  disableTapPreview,
  suppressClick,
  children,
}) => {
  const [loadedCard, setLoadedCard] = useState<Card>();
  const [unavailable, setUnavailable] = useState(false);
  const [hasHovered, setHasHovered] = useState(false);
  const [cards, setCards] = useState<CardImage[]>([]);
  const [shown, setShown] = useState<'hovered' | 'tapped'>();
  const card = givenCard ?? loadedCard;
  const awaitingCard = loadCard !== undefined && cards.length === 0 && !unavailable;
  const fogged = useSpoilerFogged(card);

  useEffect(() => {
    const faceImages =
      images && images.length > 0
        ? images.map((url, index) => ({ url, alt: index === 0 ? 'Front Image' : 'Back Image' }))
        : card
          ? getFaceImages(card, faceToShow)
          : [];
    setCards(
      faceImages.map((face) => ({
        ...face,
        isRequested: false,
        isLoaded: false,
      })),
    );
  }, [card, faceToShow, images]);

  const allImagesGotRequested = (): boolean => {
    return cards.every((card) => card.isRequested);
  };

  const placeholderCount = awaitingCard ? 1 : allImagesGotRequested() ? 0 : cards.length;
  const cardsToShow = placeholderCount || cards.filter((card) => card.isLoaded).length;

  const requestCard = () => {
    if (!loadCard || card) {
      return;
    }
    setUnavailable(false);
    loadCard()
      .then((found) => {
        setLoadedCard(found);
        setUnavailable(!found?.imageUriFrontNormal);
      })
      .catch((error) => {
        console.error('Error fetching the card to preview', error);
        setUnavailable(true);
      });
  };

  const onImageLoaded = (imgIndex: number, wasSuccessful: boolean) => {
    setCards((previousCardsState) =>
      previousCardsState.map((card, index) => {
        if (index !== imgIndex) {
          return card;
        }

        return {
          ...card,
          isRequested: true,
          isLoaded: wasSuccessful,
        };
      }),
    );
  };

  return (
    <HoverPreview
      empty={cards.length === 0 && !awaitingCard}
      previewCount={cardsToShow}
      tapPreviewEnabled={!disableTapPreview && (cards.length > 0 || loadCard !== undefined)}
      suppressClick={suppressClick}
      onFirstShow={() => setHasHovered(true)}
      onVisibleChange={(visible, tapped) => {
        setShown(visible ? (tapped ? 'tapped' : 'hovered') : undefined);
        if (visible) {
          requestCard();
        }
      }}
      onPreviewTap={fogged ? revealAllSpoilers : undefined}
      preview={
        <div className="relative flex min-w-0">
          {/* Holds the place of the first face until there is one, then lies over the faces while they load. */}
          <Reveal fade className={cards.length > 0 ? styles.overlay : undefined}>
            {placeholderCount > 0 && (
              <div key="placeholder" className="flex">
                {Array.from({ length: placeholderCount }, (_, i) => (
                  <img key={i} src={cardBack.src} alt="Card Back" />
                ))}
                <Loader centered />
              </div>
            )}
          </Reveal>
          {hasHovered &&
            cards
              .filter((face) => !allImagesGotRequested() || face.isLoaded)
              .map((face, index) => (
                <SpoilerFog
                  key={index}
                  name={card?.name ?? ''}
                  spoiler={card?.spoiler ?? false}
                  interactive={false}
                  className="min-w-0"
                >
                  <img
                    src={face.url}
                    alt={face.alt}
                    /* set flag after image loading is complete */
                    onLoad={() => onImageLoaded(index, true)}
                    onError={() => onImageLoaded(index, false)}
                  />
                </SpoilerFog>
              ))}
          <Reveal fade className={styles.overlay}>
            {fogged && shown && <SpoilerCaption tapped={shown === 'tapped'} />}
          </Reveal>
        </div>
      }
    >
      {children}
    </HoverPreview>
  );
};

export default CardTooltip;
