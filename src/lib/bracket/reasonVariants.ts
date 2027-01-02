import { BracketReason, Variant, VariantsApi } from '@space-cow-media/spellbook-client';

/* A search takes up to 20 conditions, and an id counts as two, since it can also be the one of an alias. */
const IDS_PER_QUERY = 10;

export function reasonVariantIds(reasons: BracketReason[], excluded?: string): string[] {
  return [...new Set(reasons.flatMap((reason) => reason.variants))].filter((id) => id !== excluded);
}

export function variantIdQueries(ids: string[]): string[] {
  return Array.from({ length: Math.ceil(ids.length / IDS_PER_QUERY) }, (_, index) =>
    ids
      .slice(index * IDS_PER_QUERY, (index + 1) * IDS_PER_QUERY)
      .map((id) => `sid:${id}`)
      .join(' or '),
  );
}

export async function fetchVariantsById(api: VariantsApi, ids: string[]): Promise<Variant[]> {
  const pages = await Promise.all(
    variantIdQueries(ids).map((q) => api.variantsList({ q, limit: IDS_PER_QUERY, groupByCombo: false })),
  );
  const found = new Map(pages.flatMap((page) => page.results).map((variant) => [variant.id, variant]));
  return ids.map((id) => found.get(id)).filter((variant) => variant !== undefined);
}
