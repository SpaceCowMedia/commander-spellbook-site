import Modal from 'components/layout/Modal/Modal';
import React, { addTransitionType, startTransition, useEffect, useState, ViewTransition } from 'react';
import Dimmer from 'components/ui/Dimmer/Dimmer';
import TextWithMagicSymbol from 'components/symbols/TextWithMagicSymbol/TextWithMagicSymbol';
import ExternalLink from 'components/layout/ExternalLink/ExternalLink';
import { TemplateInVariant } from '@space-cow-media/spellbook-client';
import { ReplacementCard } from 'lib/card/replacements';
import CardLink from 'components/card/CardLink/CardLink';
import { cachedTemplateReplacements } from 'lib/card/templateReplacementsCache';
import FadingImage from 'components/ui/FadingImage/FadingImage';
import ErrorMessage from 'components/submission/ErrorMessage/ErrorMessage';
import { loadingErrorMessage } from 'lib/http/httpErrors';
import LoadMoreButton from 'components/ui/LoadMoreButton/LoadMoreButton';
import Reveal from 'components/layout/Reveal/Reveal';
import Swap from 'components/layout/Swap/Swap';
import SpoilerFog from 'components/card/SpoilerFog/SpoilerFog';
import pressable from 'lib/react/pressable';
import { LOAD_MORE, TEMPLATE_MORPH_SHARE } from 'lib/viewTransitions';

interface Props {
  template: TemplateInVariant;
  textTrigger?: (_count?: number) => React.ReactNode;
  open?: boolean;
  onOpenChange?: (_open: boolean) => void;
  // The card of the list that shares its name with the one shown elsewhere, to grow out of it.
  morph?: { name: string; cardId?: string };
}

const CARD_MOVE = { [LOAD_MORE]: 'cardMove', default: 'none' };
const BUTTON_MOVE = { [LOAD_MORE]: 'loadMore', default: 'none' };

const TemplateReplacementsModal: React.FC<Props> = ({ template, textTrigger, open, onOpenChange, morph }) => {
  const title = `Replacement list for “${template.template.name}”`;
  const [loading, setLoading] = useState(false);
  const [localOpen, setLocalOpen] = useState(false);
  const isOpen = open ?? localOpen;
  const setIsOpen = onOpenChange ?? setLocalOpen;
  const [count, setCount] = useState<number | undefined>(undefined);
  const [nextPage, setNextPage] = useState<number | undefined>(0);
  const [error, setError] = useState('');
  const [results, setResults] = useState<ReplacementCard[]>([]);
  // Only the last row moves when cards are added after it, and it is in the last page.
  const [pageStarts, setPageStarts] = useState<number[]>([]);
  const movableFrom = pageStarts.at(-2) ?? 0;
  const loadedMoreFrom = pageStarts.length > 1 ? pageStarts[pageStarts.length - 1] : results.length;
  const morphIndex = results.findIndex((result) => result.id === morph?.cardId);

  const fetchNextResults = async (more = false) => {
    if (nextPage === undefined || loading) {
      return;
    }
    setLoading(true);
    try {
      const page = await cachedTemplateReplacements(template.template, nextPage);
      const show = () => {
        setError('');
        setCount(page.count);
        setNextPage(page.nextPage);
        setPageStarts(pageStarts.concat(results.length));
        setResults(results.concat(page.results));
        setLoading(false);
      };
      if (more) {
        startTransition(() => {
          addTransitionType(LOAD_MORE);
          show();
        });
      } else {
        show();
      }
    } catch (err) {
      console.error(err);
      setError(await loadingErrorMessage(err));
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!loading && !results.length) {
      fetchNextResults();
    }
  }, []);

  return (
    <>
      {!textTrigger && (
        <button
          className="button z-10 h-8 w-max px-3! py-0! text-sm whitespace-nowrap dark:backdrop-brightness-25"
          onClick={() => setIsOpen(true)}
        >
          <Swap inline id={count}>
            View {!!count && count + ' '}Cards
          </Swap>
        </button>
      )}
      {textTrigger && (
        <span className="cursor-pointer" {...pressable(() => setIsOpen(true))} aria-haspopup="dialog">
          {textTrigger(count)}
        </span>
      )}
      <Modal label={title} closeIcon size="large" open={isOpen} onClose={() => setIsOpen(false)}>
        <Reveal fade>{loading && count === undefined && <Dimmer loading />}</Reveal>
        {title && (
          <h2 className="text-center text-2xl font-bold mb-8">
            <TextWithMagicSymbol text={title} />
          </h2>
        )}
        {template.quantity > 1 && (
          <h3 className="text-center font-bold mb-8 underline">Quantity Needed: {template.quantity}</h3>
        )}
        {template.template.scryfallQuery && (
          <ExternalLink
            href={
              'https://scryfall.com/search?q=' +
              encodeURIComponent(`(${template.template.scryfallQuery}) legal:commander`)
            }
            className="text-center block mb-8"
          >
            View on Scryfall
          </ExternalLink>
        )}
        <Swap id={count === undefined ? 'loading' : 'results'}>
          {count !== undefined && (
            <div className="flex flex-wrap gap-3 justify-center">
              {results.map((result, index) => {
                const morphing = isOpen && index === morphIndex;
                // Lazy, so that opening the list doesn't wait for every card to load, but Load More waits for its own.
                const image = (
                  <FadingImage
                    className="rounded-xl"
                    width="240"
                    height="334"
                    src={result.images[0]}
                    alt={result.name}
                    loading={morphing || index >= loadedMoreFrom ? 'eager' : 'lazy'}
                  />
                );
                return (
                  <ViewTransition key={result.id} update={index >= movableFrom ? CARD_MOVE : 'none'} default="none">
                    <SpoilerFog className="replacementCard" name={result.name} spoiler={result.spoiler}>
                      <CardLink
                        card={{ id: result.cardId, oracleId: result.oracleId, name: result.name }}
                        disableMobileSingleClickAsPreview
                      >
                        {morphing && morph ? (
                          <ViewTransition name={morph.name} share={TEMPLATE_MORPH_SHARE} default="none">
                            {image}
                          </ViewTransition>
                        ) : (
                          image
                        )}
                      </CardLink>
                    </SpoilerFog>
                  </ViewTransition>
                );
              })}
            </div>
          )}
        </Swap>
        <ErrorMessage announced>{error && `The cards could not be loaded. ${error}`}</ErrorMessage>
        <ViewTransition update={BUTTON_MOVE} default="none">
          <div className="replacementsFooter flex justify-center w-full mt-3">
            <LoadMoreButton
              available={nextPage !== undefined && (nextPage > 0 || !!error)}
              loading={loading}
              onClick={() => fetchNextResults(results.length > 0)}
            >
              {error ? 'Try again' : 'Load More'}
            </LoadMoreButton>
          </div>
        </ViewTransition>
      </Modal>
    </>
  );
};

export default TemplateReplacementsModal;
