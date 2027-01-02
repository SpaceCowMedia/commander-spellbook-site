import { Variant, VariantsApi, VariantStatusEnum } from '@space-cow-media/spellbook-client';
import { DEFAULT_ORDERING } from 'lib/constants';
import { httpErrorStatus } from 'lib/http/httpErrors';
import { variantsQuery } from 'lib/search/variantsQuery';

const NOT_AN_EXAMPLE = '-is:example';
const CANDIDATES_LIMIT = 50;

/* The variants of the group that share all the cards of the example but one. */
export function nearTwinQuery(example: Variant): string | undefined {
  const oracleIds = example.uses.map((card) => card.card.oracleId);
  if (oracleIds.length < 2) {
    return undefined;
  }
  const allButOne = oracleIds.map(
    (_, skipped) =>
      `(${oracleIds
        .filter((__, index) => index !== skipped)
        .map((oracleId) => `oracleid:${oracleId}`)
        .join(' ')})`,
  );
  return `${NOT_AN_EXAMPLE} (${allButOne.join(' OR ')})`;
}

function includedComboIds(variant: Variant): string {
  return variant.includes
    .map((combo) => combo.id)
    .sort((a, b) => a - b)
    .join(',');
}

export function pickExplainedVariant(example: Variant, candidates: Variant[]): Variant | undefined {
  const explained = candidates.filter(
    (candidate) => candidate.status === VariantStatusEnum.Ok && !!candidate.description?.trim(),
  );
  const includes = includedComboIds(example);
  return explained.find((candidate) => includedComboIds(candidate) === includes) ?? explained[0];
}

export interface CardSwap {
  inExample: string[];
  inExplained: string[];
}

function pieces(variant: Variant): { id: string; name: string }[] {
  return [
    ...variant.uses.map(({ card }) => ({ id: `card-${card.id}`, name: card.name })),
    ...variant.requires.map(({ template }) => ({ id: `template-${template.id}`, name: template.name })),
  ];
}

export function cardSwap(example: Variant, explained: Variant): CardSwap {
  const examplePieces = pieces(example);
  const explainedPieces = pieces(explained);
  const onlyIn = (side: typeof examplePieces, other: typeof examplePieces) =>
    side.filter((piece) => !other.some((otherPiece) => otherPiece.id === piece.id)).map((piece) => piece.name);
  return { inExample: onlyIn(examplePieces, explainedPieces), inExplained: onlyIn(explainedPieces, examplePieces) };
}

export async function findExplainedVariant(variantsApi: VariantsApi, example: Variant): Promise<Variant | null> {
  const candidates = (q: string) =>
    variantsApi
      .variantsList({
        groupByCombo: false,
        ordering: DEFAULT_ORDERING,
        limit: CANDIDATES_LIMIT,
        q: `${variantsQuery(example.id)} ${q}`,
      })
      .then((page) => pickExplainedVariant(example, page.results));
  const twinQuery = nearTwinQuery(example);
  const twin = twinQuery
    ? await candidates(twinQuery).catch((error) => {
        // Many cards make a query longer than the search takes
        if (httpErrorStatus(error) !== 400) {
          throw error;
        }
        return undefined;
      })
    : undefined;
  return twin ?? (await candidates(NOT_AN_EXAMPLE)) ?? null;
}
