import { variantsQuery } from 'lib/search/variantsQuery';

// The variants of a combo used to be listed by a `variant` parameter next to the query. An old link still carrying it
// is rewritten to the term that took its place, so it keeps listing the same combos.
export default function rewriteLegacyVariantParameter(query: string, variantId?: string | null): string {
  if (!variantId) {
    return query;
  }
  return query.trim() ? `${variantsQuery(variantId)} (${query})` : variantsQuery(variantId);
}
