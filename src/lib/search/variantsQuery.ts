/* The id is in quotes because that of a single card is a number, which would search for how many variants there are. */
export const variantsQuery = (variantId: string) => `variant:"${variantId}"`;

export const variantsPath = (variantId: string) =>
  `/search/?${new URLSearchParams({ q: variantsQuery(variantId), groupByCombo: 'false' })}`;
