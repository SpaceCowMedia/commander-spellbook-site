import CardsBanner from 'components/card/CardsBanner/CardsBanner';
import CardName from 'components/card/CardName/CardName';
import { comboSubtitle, comboTitleCards, NO_CARDS_TITLE } from 'lib/comboTitle';
import CardGroup from 'components/combo/CardGroup/CardGroup';
import ColorIdentity from 'components/symbols/ColorIdentity/ColorIdentity';
import ComboList, { ComboListItem } from 'components/combo/ComboList/ComboList';
import styles from './combo.module.scss';
import ComboSidebarLinks from 'components/combo/ComboSidebarLinks/ComboSidebarLinks';
import { withApiErrorPage } from 'lib/http/apiErrorPage';
import SpellbookHead from 'components/layout/SpellbookHead/SpellbookHead';
import React, { useEffect, useState } from 'react';
import PrerequisiteList from 'components/combo/PrerequisiteList/PrerequisiteList';
import ComboWidget from 'components/combo/ComboWidget/ComboWidget';
import { getPrerequisiteList } from 'lib/combo/prerequisitesProcessor';
import EDHRECService from 'services/edhrec.service';
import NoCombosFound from 'components/search/NoCombosFound/NoCombosFound';
import {
  FindMyCombosApi,
  ResponseError,
  Variant,
  VariantDetail,
  VariantAliasesApi,
  VariantsApi,
  VariantStatusEnum,
} from '@space-cow-media/spellbook-client';
import ComboExample from 'components/combo/ComboExample/ComboExample';
import { findExplainedVariant } from 'lib/combo/explainedVariant';
import { deckOf } from 'lib/findMyCombos/countDeckCards';
import { apiConfiguration } from 'services/api.service';
import BulkApiService from 'services/bulk-api.service';
import Loader from 'components/ui/Loader/Loader';
import ComboResults from 'components/search/ComboResults/ComboResults';
import Link from 'next/link';
import { DEFAULT_ORDERING } from 'lib/constants';
import { getNameWithUsedFace } from 'lib/card/faces';
import { SpoilerContext } from 'lib/card/spoilers';
import useFoolsDay, { bonusResult, explanationStep } from 'lib/foolsDay';
import ComboMeta from 'components/combo/ComboMeta/ComboMeta';
import LegalityTable from 'components/layout/LegalityTable/LegalityTable';
import {
  comboCanonicalPath,
  comboDescription,
  comboImageUrl,
  comboJsonLd,
  comboName,
  comboTitle,
} from 'components/combo/comboSeo';

interface Props {
  combo?: VariantDetail;
  /* the variant that explains an example combo, null when none was found */
  explained?: Variant | null;
  alternatives?: Variant[];
}

const MAX_VARIANTS_COUNT = 50;

const Combo: React.FC<Props> = ({ combo, explained, alternatives }) => {
  const [variants, setVariants] = useState<Variant[]>();
  const [variantCount, setVariantCount] = useState((combo?.variantCount ?? 1) - 1);
  const configuration = apiConfiguration();
  const variantsApi = new VariantsApi(configuration);
  const foolsDay = useFoolsDay();

  const loadVariants = async (combo: Variant) => {
    setVariants(undefined);
    try {
      const variants = await variantsApi.variantsList({
        groupByCombo: false,
        variant: combo.id,
        limit: MAX_VARIANTS_COUNT,
        ordering: DEFAULT_ORDERING,
        q: `-sid:"${combo.id}"`,
        count: true,
      });
      setVariantCount(variants.count || variantCount);
      setVariants(variants.results);
    } catch (err) {
      console.error('Error fetching variants', err);
    }
  };

  useEffect(() => {
    setVariants(undefined);
    setVariantCount((combo?.variantCount ?? 1) - 1);
    if (combo && combo.variantCount > 1) {
      loadVariants(combo);
    }
  }, [combo]);

  if (combo) {
    const cardNamesWithQuantities: ComboListItem[] = combo.uses.map((card) => ({
      text: card.quantity > 1 ? `${card.quantity} ${getNameWithUsedFace(card)}` : getNameWithUsedFace(card),
      icon: 'card',
    }));
    const templateNamesWithQuantities: ComboListItem[] = combo.requires.map((template) => ({
      text: template.quantity > 1 ? `${template.quantity}x ${template.template.name}` : template.template.name,
      icon: 'template',
    }));

    const identity = combo.identity;
    const prerequisites = getPrerequisiteList(combo);
    const steps = combo.description?.split('\n') ?? [];
    const stepCount = steps.filter((step) => step.trim() !== '').length;
    const notes = combo.notes?.split('\n')?.filter((note) => note.length > 0);
    const results = combo.produces
      .filter((feature) => feature.feature.name.toLowerCase() !== 'lock')
      .map((feature) => (feature.quantity > 1 ? `${feature.quantity} ${feature.feature.name}` : feature.feature.name));

    const description = comboDescription(combo, results, stepCount);
    const isExample = combo.status === VariantStatusEnum.E;

    return (
      <SpoilerContext value={combo.spoiler}>
        <SpellbookHead
          title={comboTitle(combo)}
          description={description}
          socialDescription={results.reduce((str, result) => str + `\n  * ${result}`, 'Combo Results:')}
          // A search hands its query over through the URL before the search bar drops it, so the
          // combo is indexed under its plain address rather than once per query that leads to it.
          canonicalPath={comboCanonicalPath(combo)}
          // Image URL must be absolute to properly work on Reddit, even though the specification says it can be relative
          imageUrl={comboImageUrl(combo)}
          imageAlt={`Summary of the ${comboName(combo)}`}
          jsonLd={comboJsonLd(combo, description)}
        />
        <CardsBanner
          cards={combo.uses}
          title={
            combo.uses.length === 0
              ? NO_CARDS_TITLE
              : comboTitleCards(combo.uses).map(({ card, quantity }, index) => (
                  <React.Fragment key={index}>
                    {index > 0 && ' | '}
                    {quantity > 1 && `${quantity} `}
                    <CardName name={card.name} />
                  </React.Fragment>
                ))
          }
          subtitle={comboSubtitle(combo.uses, combo.requires)}
          className="hidden sm:block"
        />
        <CardGroup key={combo.id} cards={combo.uses} templates={combo.requires} />
        <div className="container md:flex flex-row">
          <div className="w-full md:w-2/3">
            <div className="md:hidden pt-4">
              <ColorIdentity identity={identity} />
            </div>

            <ComboList
              title="Cards"
              id="combo-cards"
              className="lg:hidden"
              includeCardLinks
              cardsInCombo={combo.uses}
              templatesInCombo={combo.requires}
              iterations={cardNamesWithQuantities.concat(templateNamesWithQuantities)}
              emptyText="This combo doesn't require any specific cards."
            />

            <PrerequisiteList
              prerequisites={prerequisites}
              id="combo-prerequisites"
              cardsInCombo={combo.uses}
              templatesInCombo={combo.requires}
            />

            {isExample ? (
              <ComboExample combo={combo} explained={explained ?? null} />
            ) : (
              <ComboList
                title="Steps"
                id="combo-steps"
                iterations={foolsDay && stepCount > 0 ? [...steps, explanationStep(stepCount)] : steps}
                cardsInCombo={combo.uses}
                templatesInCombo={combo.requires}
                showNumbers
                appendPeriod
                emptyText="This combo doesn't have any steps."
              />
            )}

            {notes != null && notes.length > 0 && (
              <ComboList
                title="Notes"
                id="combo-notes"
                iterations={notes}
                cardsInCombo={combo.uses}
                templatesInCombo={combo.requires}
                appendPeriod
              />
            )}

            <ComboList
              title="Results"
              id="combo-results"
              iterations={foolsDay && results.length > 0 ? [...results, bonusResult(combo.id)] : results}
              cardsInCombo={combo.uses}
              templatesInCombo={combo.requires}
              appendPeriod
              emptyText="This combo doesn't produce notable results."
            />

            <ComboMeta key={combo.id} combo={combo} />

            <ComboWidget combo={combo} />
          </div>

          <aside className="w-full md:w-1/3 text-center">
            <div id="combo-color-identity" className="my-4 hidden md:block">
              <ColorIdentity identity={identity} />
            </div>

            {!combo.legalities?.commander && (
              <div className={styles.bannedWarning}>WARNING: Combo contains cards that are banned in Commander</div>
            )}

            {combo.spoiler && (
              <div className={styles.previewedWarning}>
                WARNING: Combo contains cards that have not been released yet (and are not yet legal in Commander)
              </div>
            )}

            <ComboSidebarLinks
              cards={combo.uses.map((card) => card.card.name)}
              edhrecLink={combo.popularity && combo.popularity > 0 ? EDHRECService.getComboUrl(combo) : undefined}
              comboId={combo.id}
              tcgPlayerPrice={combo.prices?.tcgplayer || '-'}
              cardKingdomPrice={combo.prices?.cardkingdom || '-'}
              combo={combo}
            />

            <LegalityTable legalities={combo.legalities} />
          </aside>
        </div>
        <div className="container flex-row">
          <div className="w-full">
            {variantCount > 0 && (
              <>
                <ComboList
                  title="Variants of this combo"
                  id="combo-variants"
                  iterations={
                    variants === undefined
                      ? []
                      : [
                          `Below you find ${variants.length == variantCount ? `all ${variants.length}` : `${variants.length} out of ${variantCount} total`} variants of this combo, with the alternative cards highlighted.`,
                        ]
                  }
                />
                {variants === undefined && <Loader />}
                {variants && variants.length == 0 && <p>No other variants found</p>}
              </>
            )}
          </div>
          {variants && variants.length > 0 && (
            <ComboResults
              results={variants}
              sort="popularity"
              hideVariants={true}
              decklistMessage=""
              deck={deckOf(combo)}
            />
          )}
          {variants && variants.length > 0 && (
            <div className="flex justify-center">
              <Link href={`/search?variant=${combo.id}&groupByCombo=false`} className="button">
                Show all {combo.variantCount} variants
              </Link>
            </div>
          )}
        </div>
      </SpoilerContext>
    );
  } else if (alternatives) {
    return (
      <>
        <SpellbookHead
          title="Combo Not Found"
          description="The combo you are looking for could not be found. Here are some similar alternatives."
          noindex
        />
        <div className="static-page">
          <NoCombosFound single={true} alternatives={alternatives} criteria="similar" />
        </div>
      </>
    );
  }
};

export default Combo;

export const getServerSideProps = withApiErrorPage(async (context) => {
  const { params } = context;

  if (!params || !params.id || typeof params.id !== 'string') {
    return {
      notFound: true,
    };
  }

  const configuration = apiConfiguration(context);
  const variantsApi = new VariantsApi(configuration);

  try {
    // 1. Check the backend
    const backendCombo = await variantsApi.variantsRetrieve({ id: params.id });
    if (backendCombo.status !== VariantStatusEnum.E) {
      return {
        props: {
          combo: backendCombo,
        },
      };
    }
    const explained = await findExplainedVariant(variantsApi, backendCombo).catch((err) => {
      console.error('Error finding the variant that explains the example', err);
      return null;
    });
    return {
      props: {
        combo: backendCombo,
        explained,
      },
    };
  } catch (err) {
    if (!(err instanceof ResponseError && err.response.status === 404)) {
      throw err;
    }
  }

  const variantAliasesApi = new VariantAliasesApi(configuration);
  try {
    // 2. Check if it's an alias and reroute if it's found
    const alias = await variantAliasesApi.variantAliasesRetrieve({
      id: params.id,
    });
    if (alias.variant) {
      return {
        redirect: {
          destination: `/combo/${alias.variant}`,
          permanent: false,
        },
      };
    }
  } catch (err) {
    if (!(err instanceof ResponseError && err.response.status === 404)) {
      throw err;
    }
  }
  // 3. Check if it's a legacy combo and reroute if it's found
  if (!params.id.includes('-') && !isNaN(Number(params.id))) {
    const legacyComboMap = await BulkApiService.fetchLegacyMap();
    const variantId = legacyComboMap[params.id];
    if (variantId) {
      return {
        redirect: {
          destination: `/combo/${variantId}`,
          permanent: false,
        },
      };
    }
  }

  // 4. Check for alternatives with similar cards taken from the parsed combo id
  const findMyCombosApi = new FindMyCombosApi(configuration);
  const card_ids = params.id.split('--')[0].split('-');
  const results = await findMyCombosApi.findMyCombosCreate({
    deckRequest: {
      main: card_ids.map((id) => ({ card: id })),
      commanders: [],
    },
  });
  const alternatives = results
    ? results.results.included
        .concat(results.results.almostIncluded)
        .concat(results.results.almostIncludedByAddingColors)
    : [];
  if (alternatives.length > 0) {
    return {
      props: {
        alternatives,
      },
    };
  }

  // Finally 404
  return {
    notFound: true,
  };
});
