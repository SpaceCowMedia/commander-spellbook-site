import React, { useEffect, useMemo, useState } from 'react';
import pluralize from 'pluralize';
import { BracketReason, Variant, VariantDetail, VariantsApi } from '@space-cow-media/spellbook-client';
import Icon from 'components/ui/Icon/Icon';
import Loader from 'components/ui/Loader/Loader';
import Swap from 'components/layout/Swap/Swap';
import ComboResults from 'components/search/ComboResults/ComboResults';
import BracketInfo, { BracketSection } from 'components/bracket/BracketInfo/BracketInfo';
import { apiConfiguration } from 'services/api.service';
import { fetchVariantsById, reasonVariantIds } from 'lib/bracket/reasonVariants';
import styles from './comboBracket.module.scss';

interface Props {
  combo: VariantDetail;
}

function otherVariantCount(reason: BracketReason, comboId: string): number {
  return reason.variants.filter((id) => id !== comboId).length;
}

const ComboBracket: React.FC<Props> = ({ combo }) => {
  const otherIds = useMemo(() => reasonVariantIds(combo.bracketReasons, combo.id), [combo]);
  const [otherCombos, setOtherCombos] = useState<Variant[]>();
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setOtherCombos(undefined);
    setFailed(false);
    if (!otherIds.length) {
      return;
    }
    fetchVariantsById(new VariantsApi(apiConfiguration()), otherIds)
      .then(setOtherCombos)
      .catch((error) => {
        console.error('Error fetching the combos made by the cards of this combo', error);
        setFailed(true);
      });
  }, [otherIds]);

  const cards = useMemo(() => new Map(combo.uses.map(({ card }) => [card.name, card])), [combo]);

  return (
    <BracketInfo
      subject="combo"
      verdicts={combo.bracketVerdicts}
      reasons={combo.bracketReasons}
      cards={cards}
      reasonSource={(reason) => {
        const count = otherVariantCount(reason, combo.id);
        return (
          count > 0 && (
            <p className={styles.source}>
              From {pluralize('other combo', count, true)} that these cards make
              {reason.variants.includes(combo.id) && ', and from this one'}
            </p>
          )
        );
      }}
      notice={
        otherIds.length > 0 && (
          <p id="combo-bracket-raised" className={styles.raised}>
            <Icon name="triangleExclamation" className={styles.raisedIcon} />
            <span>
              The cards of this combo also make {pluralize('other combo', otherIds.length, true)}, which{' '}
              {otherIds.length > 1 ? 'count' : 'counts'} toward its bracket.
            </span>
          </p>
        )
      }
    >
      {otherIds.length > 0 && (
        <BracketSection id="combo-bracket-other-combos" title="Other combos in these cards">
          <Swap id={otherCombos ? 'combos' : failed ? 'failed' : 'loading'}>
            {otherCombos ? (
              <ComboResults results={otherCombos} hideVariants />
            ) : failed ? (
              <p>These combos could not be loaded. Reload the page to try again.</p>
            ) : (
              <Loader />
            )}
          </Swap>
        </BracketSection>
      )}
    </BracketInfo>
  );
};

export default ComboBracket;
