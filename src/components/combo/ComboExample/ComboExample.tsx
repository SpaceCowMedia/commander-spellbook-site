import React from 'react';
import Link from 'next/link';
import { Variant } from '@space-cow-media/spellbook-client';
import TextWithMagicSymbol from 'components/symbols/TextWithMagicSymbol/TextWithMagicSymbol';
import ComboResults from 'components/search/ComboResults/ComboResults';
import { cardSwap } from 'lib/combo/explainedVariant';
import { deckOf } from 'lib/findMyCombos/countDeckCards';
import { variantsPath } from 'lib/search/variantsQuery';
import { formatList } from 'lib/seo';
import styles from './comboExample.module.scss';

interface Props {
  combo: Variant;
  explained: Variant | null;
}

function explanation(combo: Variant, explained: Variant): string {
  const { inExample, inExplained } = cardSwap(combo, explained);
  const swap =
    inExample.length > 0 && inExplained.length > 0
      ? `, with ${formatList(inExample)} in place of ${formatList(inExplained)}`
      : '';
  return `This combo is an example: it works like the combo below${swap}, so follow its steps.`;
}

const ComboExample: React.FC<Props> = ({ combo, explained }) => (
  <section id="combo-example" className={styles.example} aria-labelledby="combo-example-heading">
    <h2 id="combo-example-heading" className={styles.title}>
      Steps
    </h2>
    {explained ? (
      <>
        <div className={styles.text}>
          <TextWithMagicSymbol
            text={explanation(combo, explained)}
            cardsInCombo={[...combo.uses, ...explained.uses]}
            templatesInCombo={[...combo.requires, ...explained.requires]}
          />
        </div>
        <ComboResults results={[explained]} deck={deckOf(combo)} decklistMessage="" hideVariants />
        <div className={styles.actions}>
          <Link href={`/combo/${explained.id}`} className="button">
            See the steps →
          </Link>
        </div>
      </>
    ) : (
      <p className={styles.text}>
        This combo is an example of a variant, so it has no steps of its own.
        {combo.variantCount > 1 && (
          <>
            {' '}
            <Link href={variantsPath(combo.id)}>See the other variants of this combo</Link>.
          </>
        )}
      </p>
    )}
  </section>
);

export default ComboExample;
