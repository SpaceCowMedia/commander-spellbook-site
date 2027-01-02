import React, { useMemo } from 'react';
import { EstimateBracketResult, Variant } from '@space-cow-media/spellbook-client';
import Reveal from 'components/layout/Reveal/Reveal';
import ComboResults from 'components/search/ComboResults/ComboResults';
import ErrorMessage from 'components/submission/ErrorMessage/ErrorMessage';
import BracketInfo, { BracketSection } from 'components/bracket/BracketInfo/BracketInfo';
import { BRACKET_RULES, sortReasons } from 'lib/bracket/brackets';
import { reasonVariantIds } from 'lib/bracket/reasonVariants';
import useVariantsById from 'lib/bracket/useVariantsById';

interface Props {
  results?: EstimateBracketResult;
  /* Why there is no estimate. */
  error?: string;
  deckCombos?: Variant[];
}

const NO_COMBOS: Variant[] = [];

const DeckBracket = ({ results, error, deckCombos = NO_COMBOS }: Props) => {
  const known = useMemo(() => new Map(deckCombos.map((combo) => [combo.id, combo])), [deckCombos]);
  const missingIds = useMemo(
    () => (results ? reasonVariantIds(results.reasons).filter((id) => !known.has(id)) : []),
    [results, known],
  );
  const { variants: fetched = NO_COMBOS, error: fetchError } = useVariantsById(missingIds);

  const combos = useMemo(() => {
    const all = new Map(known);
    fetched.forEach((combo) => all.set(combo.id, combo));
    return all;
  }, [known, fetched]);

  const cards = useMemo(
    () => new Map([...combos.values()].flatMap((combo) => combo.uses.map(({ card }) => [card.name, card] as const))),
    [combos],
  );

  return (
    <div className="py-4">
      <BracketInfo subject="deck" verdicts={results?.verdicts} reasons={results?.reasons} cards={cards} error={error}>
        <ErrorMessage announced>
          {fetchError && `Some of the combos behind these reasons could not be loaded. ${fetchError}`}
        </ErrorMessage>
        <Reveal>
          {results &&
            sortReasons(results.reasons).map((reason) => {
              const reasonCombos = reason.variants.map((id) => combos.get(id)).filter((combo) => combo !== undefined);
              if (!reasonCombos.length) {
                return null;
              }
              return (
                <BracketSection
                  key={reason.rule}
                  id={`deck-bracket-${reason.rule}`}
                  title={`${BRACKET_RULES[reason.rule]?.title ?? reason.rule} (${reason.variants.length})`}
                >
                  <ComboResults results={reasonCombos} hideVariants={true} growing />
                </BracketSection>
              );
            })}
        </Reveal>
      </BracketInfo>
    </div>
  );
};

export default DeckBracket;
