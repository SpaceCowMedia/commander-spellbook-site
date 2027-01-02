import React, { useEffect, useMemo, useState } from 'react';
import { EstimateBracketResult, Variant, VariantsApi } from '@space-cow-media/spellbook-client';
import Reveal from 'components/layout/Reveal/Reveal';
import ComboResults from 'components/search/ComboResults/ComboResults';
import BracketInfo, { BracketSection } from 'components/bracket/BracketInfo/BracketInfo';
import { apiConfiguration } from 'services/api.service';
import { BRACKET_RULES, sortReasons } from 'lib/bracket/brackets';
import { fetchVariantsById, reasonVariantIds } from 'lib/bracket/reasonVariants';

interface Props {
  results?: EstimateBracketResult;
  deckCombos?: Variant[];
}

const NO_COMBOS: Variant[] = [];

const DeckBracket = ({ results, deckCombos = NO_COMBOS }: Props) => {
  const known = useMemo(() => new Map(deckCombos.map((combo) => [combo.id, combo])), [deckCombos]);
  const missingIds = useMemo(
    () => (results ? reasonVariantIds(results.reasons).filter((id) => !known.has(id)) : []),
    [results, known],
  );
  const [fetched, setFetched] = useState<Variant[]>([]);

  useEffect(() => {
    setFetched([]);
    if (!missingIds.length) {
      return;
    }
    fetchVariantsById(new VariantsApi(apiConfiguration()), missingIds)
      .then(setFetched)
      .catch((error) => console.error('Error fetching the combos of the bracket estimate', error));
  }, [missingIds]);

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
      <BracketInfo subject="deck" verdicts={results?.verdicts} reasons={results?.reasons} cards={cards}>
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
