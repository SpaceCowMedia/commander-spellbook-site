import { BracketReason, Variant, VariantsApi } from '@space-cow-media/spellbook-client';

const MAX_QUERY_LENGTH = 1000;
const MAX_PAGE_SIZE = 100;

export function reasonVariantIds(reasons: BracketReason[], excluded?: string): string[] {
  return [...new Set(reasons.flatMap((reason) => reason.variants))].filter((id) => id !== excluded);
}

/* Ids joined into as few `sid:` queries as the search length and page size allow: one for nearly every combo. */
export function variantIdQueries(ids: string[]): string[] {
  const queries: string[][] = [];
  let length = 0;
  for (const id of ids) {
    const term = `sid:${id}`;
    const current = queries[queries.length - 1];
    if (!current || current.length >= MAX_PAGE_SIZE || length + term.length + 4 > MAX_QUERY_LENGTH) {
      queries.push([term]);
      length = term.length;
    } else {
      current.push(term);
      length += term.length + 4;
    }
  }
  return queries.map((terms) => terms.join(' or '));
}

export async function fetchVariantsById(api: VariantsApi, ids: string[]): Promise<Variant[]> {
  const pages = await Promise.all(
    variantIdQueries(ids).map((q) => api.variantsList({ q, limit: MAX_PAGE_SIZE, groupByCombo: false })),
  );
  const found = new Map(pages.flatMap((page) => page.results).map((variant) => [variant.id, variant]));
  return ids.map((id) => found.get(id)).filter((variant) => variant !== undefined);
}
