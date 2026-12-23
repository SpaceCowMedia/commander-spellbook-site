// Bracket tags were replaced by a verdict per bracket, and the search refuses them now. An old link searching a tag
// is rewritten to the bracket the tag used to be searchable as, so it keeps finding combos. The Banned tag had no
// bracket and is left for the search to refuse.
const TAG_BRACKETS: Record<string, number> = {
  ruthless: 4,
  r: 4,
  spicy: 3,
  s: 3,
  powerful: 3,
  p: 3,
  oddball: 2,
  o: 2,
  core: 2,
  c: 2,
  exhibition: 1,
  e: 1,
};

const TAG_TERM = /(?<!\w)(brackets?|b)([:=])("?)([a-z]+)\3(?=$|[\s)])/gi;

export default function rewriteLegacyBracketTags(query: string): string {
  return query.replace(TAG_TERM, (term, keyword: string, operator: string, _quote: string, tag: string) => {
    const bracket = TAG_BRACKETS[tag.toLowerCase()];
    return bracket === undefined ? term : `${keyword}${operator}${bracket}`;
  });
}
