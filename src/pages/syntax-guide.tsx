import React from 'react';
import styles from './syntax-guide.module.scss';
import ArtCircle from 'components/card/ArtCircle/ArtCircle';
import Link from 'next/link';
import SearchGuide from 'components/search/SearchGuide/SearchGuide';
import SpellbookHead from 'components/layout/SpellbookHead/SpellbookHead';
import SyntaxMarkdown from 'components/search/SyntaxMarkdown/SyntaxMarkdown';
import Icon, { SpellbookIcon } from 'components/ui/Icon/Icon';
import { BRACKET_ARTICLE_URL, BRACKET_RULES, bracketGuidePath, COMMANDER_BRACKETS } from 'lib/bracket/brackets';

interface SectionType {
  id: string;
  text: string;
  icon: SpellbookIcon;
}

const DATA = {
  sections: [
    {
      id: 'cards',
      text: 'Cards',
      icon: 'signature',
    },
    {
      id: 'card-type',
      text: 'Card Type',
      icon: 'seedling',
    },
    {
      id: 'card-oracle-text',
      text: 'Card Oracle Text',
      icon: 'fileLines',
    },
    {
      id: 'card-keywords',
      text: 'Card Keywords',
      icon: 'key',
    },
    {
      id: 'card-mana-value',
      text: 'Card Mana Value',
      icon: 'coins',
    },
    {
      id: 'card-power',
      text: 'Card Power / Toughness / Loyalty',
      icon: 'fist',
    },
    {
      id: 'card-color',
      text: 'Card Color',
      icon: 'pentagon',
    },
    {
      id: 'card-produced-mana',
      text: 'Card Produced Mana',
      icon: 'droplet',
    },
    {
      id: 'card-oracle-tags',
      text: 'Card Oracle Tags',
      icon: 'tag',
    },
    {
      id: 'card-oracle-id',
      text: 'Card Oracle ID',
      icon: 'hashtag',
    },
    {
      id: 'color-identity',
      text: 'Color Identity',
      icon: 'palette',
    },
    {
      id: 'prerequisites',
      text: 'Prerequisites',
      icon: 'listCheck',
    },
    {
      id: 'templates',
      text: 'Templates',
      icon: 'template',
    },
    {
      id: 'steps',
      text: 'Steps',
      icon: 'listOl',
    },
    {
      id: 'results',
      text: 'Results',
      icon: 'infinity',
    },
    {
      id: 'spellbook-id',
      text: 'Combo Identifier',
      icon: 'fingerprint',
    },
    {
      id: 'tags',
      text: 'Tags',
      icon: 'tags',
    },
    {
      id: 'commander',
      text: 'Commander',
      icon: 'commandZone',
    },
    {
      id: 'popularity',
      text: 'Popularity',
      icon: 'arrowUpRightDots',
    },
    {
      id: 'salt',
      text: 'Salt',
      icon: 'salt',
    },
    {
      id: 'price',
      text: 'Price',
      icon: 'dollarSign',
    },
    {
      id: 'legality',
      text: 'Legality',
      icon: 'scaleBalanced',
    },
    {
      id: 'variants',
      text: 'Variants',
      icon: 'copy',
    },
    {
      id: 'bracket',
      text: 'Brackets',
      icon: 'bracket',
    },
    {
      id: 'boolean-operators',
      text: 'Boolean Operators',
      icon: 'code',
    },
  ] as SectionType[],
  cardSnippets: [
    {
      search: 'kenrith golem',
      description:
        'Combos that contain a card with the word kenrith in the name and a card with the word golem in the name',
    },
    {
      search: 'card:"breath of" -card:brudiclad',
      description:
        'Combos that contain a card with the phrase "breath of" in the name, but do not include any cards with the word brudiclad in the name',
    },
    {
      search: 'card="sydri, galvanic genius"',
      description: 'Combos that contain card with the exact name "sydri, galvanic genius"',
    },
    {
      search: 'cards>2 cards<=5',
      description: 'Combos that contain more than 2 cards but at most 5 cards',
    },
    {
      search: 'all-cards:dragon',
      description: 'Combos where all cards contain the word dragon in the name',
    },
  ],
  cardTypeSnippets: [
    {
      search: 'type:land',
      description: 'Combos that contain a land card',
    },
    {
      search: '-t:creature -t:artifact',
      description: 'Combos that do not contain creature or artifact cards',
    },
    {
      search: 'all-type:artifact',
      description: 'Combos that involve only artifact cards',
    },
  ],
  cardOracleTextSnippets: [
    {
      search: 'oracle:draw',
      description: 'Combos that contain a card with the word draw in the oracle text',
    },
    {
      search: 'text:"extra turn"',
      description: 'Combos that contain a card with the phrase "extra turn" in the oracle text',
    },
    {
      search: '-o:sacrifice',
      description: 'Combos that do not contain a card with the word sacrifice in the oracle text',
    },
    {
      search: 'all-oracle:"draw a card"',
      description: 'Combos where all cards contain the phrase "draw a card" in the oracle text',
    },
  ],
  cardKeywordsSnippets: [
    {
      search: 'keyword:indestructible',
      description: 'Combos that contain a card with the keyword indestructible',
    },
    {
      search: '-keyword:partner',
      description: 'Combos that do not contain a card with the keyword partner',
    },
    {
      search: 'all-keyword:flying',
      description: 'Combos that involve only cards with flying',
    },
  ],
  cardManaValueSnippets: [
    {
      search: 'mv=0',
      description: 'Combos that contain a card with a mana value equal to 0',
    },
    {
      search: 'manavalue>10',
      description: 'Combos that contain a card with a mana value greater than 10',
    },
    {
      search: 'all-mv<=3',
      description: 'Combos where all cards have a mana value of 3 or less',
    },
  ],
  cardCharacteristicSnippets: [
    {
      search: 'power>=4',
      description: 'Combos that contain a card with a power of 4 or greater',
    },
    {
      search: 'tou=0',
      description: 'Combos that contain a card with a toughness of 0',
    },
    {
      search: 'loyalty>=5',
      description: 'Combos that contain a card with a starting loyalty of 5 or greater',
    },
    {
      search: 'all-pow<=2',
      description: 'Combos where all cards have a printed power of 2 or less',
    },
  ],
  cardColorSnippets: [
    {
      search: 'cardcolor:gw',
      description: 'Combos that contain a green and white card',
    },
    {
      search: 'all-cardcolor=2',
      description: 'Combos where all cards have exactly 2 colors',
    },
    {
      search: '-cardcolor<=simic',
      description: "Combos that don't contain a card that is within the simic color combination",
    },
  ],
  cardProducedManaSnippets: [
    {
      search: 'produces:g',
      description: 'Combos that contain a card that can produce green mana',
    },
    {
      search: 'produces=wu',
      description: 'Combos that contain a card that produces exactly white and blue mana',
    },
    {
      search: '-produces:b',
      description: "Combos that don't contain a card that can produce black mana",
    },
  ],
  cardOracleTagSnippets: [
    {
      search: 'otag:removal',
      description: 'Combos that contain a card tagged as removal, or with any tag below removal',
    },
    {
      search: 'function:manland',
      description: 'Combos that contain a land that can become a creature',
    },
    {
      search: '-otag:tutor',
      description: "Combos that don't contain a card tagged as a tutor",
    },
  ],
  cardOracleIdSnippets: [
    {
      search: 'oracleid:6ad8011d-3471-4369-9d68-b264cc027487',
      description: 'Combos that contain Sol Ring',
    },
  ],
  colorIdentitySnippets: [
    {
      search: 'coloridentity:bug',
      description: 'Combos within the black, blue, green color identity.',
    },
    {
      search: 'ci=temur',
      description: 'Combos that have exactly the blue, green, red color identity.',
    },
    {
      search: 'c<3',
      description: 'Combos that have no more than 2 colors in their color identity.',
    },
    {
      search: 'colors=3 ids>=wb',
      description:
        'Combos that have exactly 3 colors in their color identity and 2 of those colors must be white and black.',
    },
  ],
  templateSnippets: [
    {
      search: 'template:creature',
      description: 'Combos that require a template card which has the word "creature" in its name.',
    },
    {
      search: 'template="Artifact Land"',
      description: 'Combos that require a template card with the exact name "Artifact Land".',
    },
    {
      search: 'template>0',
      description: 'Combos that require at least one template card.',
    },
  ],
  resultSnippets: [
    {
      search: 'result:infinite',
      description: 'Combos that include the word "infinite" in one of the results.',
    },
    {
      search: 'result:"win the game" -result:infinite',
      description:
        'Combos that include the phrase "win the game" and do not include the word "infinite" in any of the results.',
    },
    {
      search: 'result=3',
      description: 'Combos that include exactly 3 results.',
    },
    {
      search: 'all-results:infinite',
      description: 'Combos where all results include the word "infinite".',
    },
  ],
  prerequisiteSnippets: [
    {
      search: 'prerequisite:mana',
      description: 'Combos that include the word "mana" in one of the prerequisites.',
    },
    {
      search: 'pre:"mana to cast it" -pre:permanent',
      description:
        'Combos that include the phrase "mana to cast it" in one of the prerequisites and no prerequisite with the word "permanent".',
    },
    {
      search: 'pre<=3',
      description: 'Combos that have no more than 3 prerequisites.',
    },
  ],
  stepSnippets: [
    {
      search: 'step:permanent',
      description: 'Combos that include the word "permanent" in one of the steps.',
    },
    {
      search: 'steps:"target opponent"',
      description: 'Combos that include the phrase "target opponent" in one of the steps.',
    },
    {
      search: 'steps>6',
      description: 'Combos that contain more than 6 steps.',
    },
  ],
  idSnippets: [
    {
      search: 'spellbookid:4131-4684',
      description: 'The combo for Basalt Monolith and Mesmeric Orb.',
    },
    {
      search: '-sid:4131-4684 card="Basalt Monolith"',
      description: 'Combos that contain the card Basalt Monolith, except for combo 4131-4684.',
    },
  ],
  tagSnippets: [
    {
      search: 'is:commander',
      description: 'Combos that require a commander.',
    },
    {
      search: 'is:featured',
      description: 'Combos that are featured on the home page.',
    },
    {
      search: 'is:hulkline',
      description: 'Combos that are fetchable with Protean Hulk.',
    },
    {
      search: 'is:winning',
      description: 'Combos that win the game as a result of the combo.',
    },
    {
      search: 'is:lock',
      description: 'Combos that lock your opponents out of taking some actions.',
    },
    {
      search: 'is:mld',
      description: 'Combos that destroy or otherwise disable all lands or almost all lands.',
    },
    {
      search: 'is:gamechanger',
      description: 'Combos that contain a card from the official Game Changer list.',
    },
    {
      search: '-is:tutor -is:extraturn',
      description: 'Combos that neither contain a tutor nor give you extra turns.',
    },
    {
      search: '-is:example',
      description: 'Combos that come with their own steps, leaving out examples of other variants.',
    },
  ],
  commanderSnippets: [
    {
      search: 'commander:derevi',
      description: 'Combos that require Derevi, Empyrial Tactician to be your commander.',
    },
  ],
  popularitySnippets: [
    {
      search: 'popularity>1000',
      description: 'Combos that are in more than 1000 decks according to EDHREC.',
    },
    {
      search: 'decks<10',
      description: 'Combos that are in less than 10 decks according to EDHREC.',
    },
  ],
  saltSnippets: [
    {
      search: 'salt>2.5',
      description: 'Combos with a salt score greater than 2.5.',
    },
    {
      search: 'saltiness<=1',
      description: 'Combos with a salt score of 1 or less.',
    },
    {
      search: '-salt>=3',
      description: 'Combos with a salt score, as long as it is less than 3.',
    },
    {
      search: 'salt>=0',
      description: 'Every combo that has a salt score.',
    },
  ],
  priceSnippets: [
    {
      search: 'price<5',
      description: 'Combos where the entire price of the combo is less than $5.00 according to Card Kingdom.',
    },
    {
      search: 'tcgplayer>100',
      description: 'Combos where the entire price of the combo is greater than $100.00 according to TCGplayer.',
    },
    {
      search: 'cardmarket<=100',
      description:
        'Combos where the entire price of the combo is less than or equal to €100.00 according to Cardmarket.',
    },
    {
      search: 'eur>=2.65',
      description: 'Combos where the entire price of the combo is €2.65 or more according to Cardmarket.',
    },
  ],
  legalitySnippets: [
    {
      search: 'legal:standard',
      description: 'Combos that are legal in Standard.',
    },
    {
      search: 'legal:modern',
      description: 'Combos that are legal in Modern.',
    },
    {
      search: '-legal:commander',
      description: 'Combos that contain at least one card that is banned in Commander.',
    },
  ],
  variantsSnippets: [
    {
      search: 'variants>1',
      description: 'Combos that have more than one variant.',
    },
    {
      search: 'variant:2120-5329',
      description: 'The variants of the combo with the ID 2120-5329, itself included.',
    },
  ],
  bracketSnippets: [
    {
      search: 'bracket<=3',
      description: 'Combos that fit bracket 3 or lower, at least as a judgement call.',
    },
    {
      search: 'bracket=1',
      description: 'Combos that fit every bracket, at least as a judgement call.',
    },
    {
      search: 'b>=4',
      description: 'Combos that only fit the High-Power and Unlimited brackets.',
    },
  ],
  booleanOperatorSnippets: [
    {
      search: 'kiki OR splinter',
      description:
        'Combos that contain a card with the word kiki in the name, a card with the word splinter in the name, or both.',
    },
    {
      search: 'keyword:cascade | keyword:storm',
      description: 'Combos that contain a card with either the cascade or the storm keyword.',
    },
    {
      search: 'type:instant && result:"Infinite turns"',
      description: 'Combos that contain an instant and result in infinite turns.',
    },
    {
      search: '(result:"Infinite turns" OR result:"Infinite mana") AND cards<=2',
      description: 'Two-card combos that result in either infinite turns or infinite mana.',
    },
    {
      search: 'cards<=2 -(is:mld OR is:lock)',
      description: 'Two-card combos that neither destroy all lands nor lock your opponents out.',
    },
    {
      search: '(ci:temur OR ci:jeskai) AND (result:"Infinite mana" OR result:"Infinite turns")',
      description: 'Combos within the Temur or Jeskai color identity that result in infinite mana or infinite turns.',
    },
  ],
};

const INTRODUCTION = `
You can use a variety of parameters to search the combo database.
No matter what parameter is used, capitalization will be disregarded, so a search of \`CARD:"BREATH OF" COLORIDENTITY:TEMUR RESULT:INFINITE\` is equivalent to \`card:"breath of" coloridentity:temur result:infinite\`.

> [!IMPORTANT]
> You can prefix a \`-\` to any search term to negate it, excluding all matching combos from the search result.
> For example, \`-card:" "\` will exclude all combos with a card whose name contains a space.

> [!TIP]
> You can prefix a \`all-\` or \`@\` to some search terms to require that all related entities (cards, templates or results) match the search term.
> For example, \`all-cards:dragon\` or \`@card:dragon\` will only return combos where all cards contain the word "dragon" in the name.
> You can negate it with \`-all-cards:dragon\` or \`-@card:dragon\` to exclude all combos where all cards contain the word "dragon" in the name.

Search terms are combined with \`AND\` by default, but they can also be combined with \`OR\` and grouped with parentheses.
See [Boolean Operators](#boolean-operators) for the details.
`;

const CARDS_DESCRIPTION = `
Type card names or parts of card names directly into the search bar to find combos that use those cards.
Writing a \`word\` in this way is equivalent to writing \`card:word\`.

> [!TIP]
> Accents and other diacritics are ignored; you can search for \`Deja Vu\` instead of \`Déjà Vu\`.

Put the card name inside double quotes (") to restrict the search to card names that include the entire phrase, including special characters and spaces.
For example, \`"Goblin King"\` will only find combos that contain the card Goblin King, while the search \`Goblin King\` without quotes will also find combos with both Goblin Bombardment and Darien, King of Kjeldor.
Writing \`"words with spaces"\` in this way is equivalent to writing \`card:"words with spaces"\`.

> [!TIP]
> Hyphens are also ignored, and can be removed or replaced by a single space.
> For example, \`card:"blade-blossom"\` is equivalent to \`card:"blade blossom"\` and \`card:"bladeblossom"\`

> [!TIP]
> Underscores are also ignored, and can be removed or replaced by a single space.
> For example, \`Fight the _____ Fight\` can be found with \`"Fight the _ Fight"\` or \`"Fight the Fight"\`

> [!WARNING]
> Single quotes are no longer supported in card search, since they can appear in card names.
> Instead, use double quotes. For example, \`"Goblin King"\` instead of \`'Goblin King'\`.
> In the rare case where a card name contains double quotes, you can use the backslash character to escape them.
> For example, \`card:"Henzie \\\\"Toolbox\\\\" Torre"\`.

### \`card\` operators

* \`card:text\` searches for combos containing a card whose name contains _text_
* \`card=text\` searches for combos containing a card named exactly _text_
* \`card<number\` searches for combos with less than _number_ cards
* \`card<=number\` searches for combos with less than or equal _number_ cards
* \`card>number\` searches for combos with more than _number_ cards
* \`card>=number\` searches for combos with at least _number_ cards
* \`card=number\` or \`card:number\` searches for combos with exactly _number_ cards

### \`card\` keyword aliases

* \`cards\`

### \`card\` prefixes

* \`all-\` or \`@\` requires that all cards match the search term (not compatible with number operators)
* \`-\` negates the search term
`;

const CARD_TYPE_DESCRIPTION = `
You can search for combos that contain specific card types.
For example, \`cardtype:land\` searches for combos that contain at least one land.

> [!NOTE]
> Double-faced cards and split cards have their type line split by two slashes (\`//\`).
> For example, [Delver of Secrets](https://scryfall.com/search?q=!%22Delver%20of%20Secrets%22) has
> \`Creature — Human Wizard // Creature — Human Insect\` as its type line.

### \`cardtype\` operators

* \`cardtype:text\` searches for combos containing a card whose type line contains _text_
* \`cardtype=text\` searches for combos containing a card whose type line is exactly _text_

### \`cardtype\` keyword aliases

* \`type\`
* \`types\`
* \`t\`

### \`cardtype\` prefixes

* \`all-\` or \`@\` requires that all cards match the search term
* \`-\` negates the search term
`;

const CARD_ORACLE_TEXT_DESCRIPTION = `
You can search for combos that contain cards with specific oracle text.
For example, \`cardoracle:draw\` searches for combos that contain at least one card whose oracle text contains the word "draw".

> [!NOTE]
> Double-faced cards and split cards have their oracle texts concatenated.

### \`cardoracle\` operators

* \`cardoracle:text\` searches for combos containing a card whose oracle text contains _text_
* \`cardoracle=text\` searches for combos containing a card whose oracle text is exactly _text_

### \`cardoracle\` keyword aliases

* \`oracle\`
* \`text\`
* \`o\`

### \`cardoracle\` prefixes

* \`all-\` or \`@\` requires that all cards match the search term
* \`-\` negates the search term
`;

const CARD_KEYWORDS_DESCRIPTION = `
You can search for combos that contain cards with specific keywords.
For example, \`cardkeywords:indestructible\` searches for combos that contain at least one card with the keyword "indestructible".

### \`cardkeywords\` operators

* \`cardkeywords:text\` searches for combos containing a card that has the keyword _text_

### \`cardkeywords\` keyword aliases

* \`cardkeyword\`
* \`keyword\`
* \`keywords\`
* \`kw\`

### \`cardkeywords\` prefixes

* \`all-\` or \`@\` requires that all cards match the search term
* \`-\` negates the search term
`;

const CARD_MANA_VALUE_DESCRIPTION = `
You can search for combos that contain cards with specific mana values.
For example, \`cardmanavalue>10\` searches for combos that contain at least one card with a mana value greater than 10.

### \`cardmanavalue\` operators

* \`cardmanavalue=number\` or \`cardmanavalue:number\` searches for combos containing a card with a mana value of _number_
* \`cardmanavalue>number\` searches for combos containing a card with a mana value greater than _number_
* \`cardmanavalue>=number\` searches for combos containing a card with a mana value greater than or equal to _number_
* \`cardmanavalue<number\` searches for combos containing a card with a mana value less than _number_
* \`cardmanavalue<=number\` searches for combos containing a card with a mana value less than or equal to _number_

### \`cardmanavalue\` keyword aliases

* \`manavalue\`
* \`mv\`
* \`cmc\`

### \`cardmanavalue\` prefixes

* \`all-\` or \`@\` requires that all cards match the search term
* \`-\` negates the search term
`;

const CARD_POWER_TOUGHNESS_LOYALTY_DESCRIPTION = `
You can search for combos that contain cards with a specific power, toughness or starting loyalty.
For example, \`cardpower>=4\` searches for combos that contain at least one card with a power of 4 or greater.

> [!NOTE]
> Only numbers are compared: a card printing \`*\` or \`X\` instead, such as [Tarmogoyf](https://scryfall.com/search?q=!%22Tarmogoyf%22), matches none of these searches.

### \`cardpower\`, \`cardtoughness\` and \`cardloyalty\` operators

* \`cardpower=number\` or \`cardpower:number\` searches for combos containing a card with a power of _number_
* \`cardpower>number\` searches for combos containing a card with a power greater than _number_
* \`cardpower>=number\` searches for combos containing a card with a power greater than or equal to _number_
* \`cardpower<number\` searches for combos containing a card with a power less than _number_
* \`cardpower<=number\` searches for combos containing a card with a power less than or equal to _number_

\`cardtoughness\` and \`cardloyalty\` support the same operators, comparing the toughness and the starting loyalty of a card instead.

### \`cardpower\`, \`cardtoughness\` and \`cardloyalty\` keyword aliases

* \`power\` and \`pow\` for \`cardpower\`
* \`toughness\` and \`tou\` for \`cardtoughness\`
* \`loyalty\` and \`loy\` for \`cardloyalty\`

### \`cardpower\`, \`cardtoughness\` and \`cardloyalty\` prefixes

* \`all-\` or \`@\` requires that all cards match the search term, so a card without a number to compare fails it
* \`-\` negates the search term
`;

const CARD_COLOR_DESCRIPTION = `
You can search for combos that contain cards of specific colors. For example, \`cardcolor:gw\` searches for combos that contain at least one green and white card.

The cardcolor parameter accepts full color names (such as \`green\`), single character abbreviations (\`w\`, \`u\`, \`b\`, \`r\`, \`g\`, and \`c\` for colorless),
and many color combination nicknames (\`boros\`, \`sultai\`, \`fivecolor\`, \`penta\`, etc.).

### \`cardcolor\` operators

* \`cardcolor:text\` or \`cardcolor=text\` search for combos containing a card whose color is _text_
* \`cardcolor<text\` searches for combos containing a card within _text_ color combination but excludes cards whose color is exactly _text_
* \`cardcolor<=text\` searches for combos containing a card within _text_ color combination
* \`cardcolor>text\` searches for combos containing a card whose color contains _text_ but is not exactly _text_
* \`cardcolor>=text\` searches for combos containing a card whose color contains _text_
* \`cardcolor:number\` or \`cardcolor=number\` searches for combos containing a card that is exactly _number_ colors
* \`cardcolor>number\` searches for combos containing a card that is more than _number_ colors
* \`cardcolor>=number\` searches for combos containing a card that is _number_ or more colors
* \`cardcolor<number\` searches for combos containing a card that is fewer than _number_ colors
* \`cardcolor<=number\` searches for combos containing a card that is _number_ or fewer colors

### \`cardcolor\` keyword aliases

* \`cardcolors\`

### \`cardcolor\` prefixes
* \`all-\` or \`@\` requires that all cards match the search term
* \`-\` negates the search term
`;

const CARD_PRODUCED_MANA_DESCRIPTION = `
You can search for combos that contain cards that can produce mana of specific colors.
For example, \`cardproduces:g\` searches for combos that contain at least one card that can produce green mana.

The cardproduces parameter accepts the same colors as [cardcolor](#card-color): full color names (such as \`green\`), single character abbreviations (\`w\`, \`u\`, \`b\`, \`r\`, \`g\`),
and many color combination nicknames (\`boros\`, \`sultai\`, \`fivecolor\`, \`penta\`, etc.).

> [!NOTE]
> Only the five colors are compared: colorless mana is not taken into account, and neither is the amount of mana a card produces.

### \`cardproduces\` operators

* \`cardproduces:text\` or \`cardproduces>=text\` searches for combos containing a card that can produce every color of _text_
* \`cardproduces=text\` searches for combos containing a card that produces exactly the colors of _text_
* \`cardproduces<=text\` searches for combos containing a card that produces no color outside of _text_, including cards that produce no colored mana at all

### \`cardproduces\` keyword aliases

* \`produces\`

### \`cardproduces\` prefixes

* \`all-\` or \`@\` requires that all cards match the search term
* \`-\` negates the search term
`;

const CARD_ORACLE_TAGS_DESCRIPTION = `
Scryfall [tags cards](https://scryfall.com/docs/tagger-tags) by what they do, and you can search for combos by the oracle tags of their cards.
For example, \`cardoracletag:removal\` searches for combos that contain at least one card tagged as removal.

> [!TIP]
> A tag can be written in several ways: capitalization, spaces and hyphens are ignored, and so are the aliases of a tag.
> For example, \`manland\`, \`man-land\` and \`creatureland\` all find the same tag.

> [!NOTE]
> Tags are organized in a hierarchy, and a tag also finds the cards tagged with any tag below it.
> For example, \`otag:removal\` finds the cards of every tag below removal, even though no card is tagged as removal directly.

### \`cardoracletag\` operators

* \`cardoracletag:text\` searches for combos containing a card tagged as _text_, or with a tag below _text_

### \`cardoracletag\` keyword aliases

* \`oracletag\`
* \`otag\`
* \`function\`

### \`cardoracletag\` prefixes

* \`all-\` or \`@\` requires that all cards match the search term
* \`-\` negates the search term
`;

const CARD_ORACLE_ID_DESCRIPTION = `
Every card has a Scryfall Oracle ID, shared by all of its printings, that names it regardless of how its name is written.
For example, \`cardoracleid:6ad8011d-3471-4369-9d68-b264cc027487\` searches for combos that contain Sol Ring.

### \`cardoracleid\` operators

* \`cardoracleid:id\` or \`cardoracleid=id\` searches for combos containing the card whose Scryfall Oracle ID is _id_

### \`cardoracleid\` keyword aliases

* \`oracleid\`

### \`cardoracleid\` prefixes

* \`all-\` or \`@\` requires that all cards match the search term
* \`-\` negates the search term
`;

const COLOR_IDENTITY_DESCRIPTION = `
Each combo has a color identity determined by the color identities of its cards. This strictly follows Commander color identity rules.
By default, the color identity search finds all combos that a deck of that color identity could include. For example, \`coloridentity:bg\`
finds two-color black-green combos, but also monocolor black, monocolor green, and colorless combos.

The coloridentity parameter accepts full color names (such as \`green\`), single character abbreviations (\`w\`, \`u\`, \`b\`, \`r\`, \`g\`, and \`c\` for colorless),
and many color combination nicknames (\`boros\`, \`sultai\`, \`fivecolor\`, \`penta\`, etc.).

> [!NOTE]
> Color is different from color identity. [Noble Hierarch](https://scryfall.com/search?q=!%22Noble%20Hierarch%22)
> is always green, white, and blue for the purpose of these searches.

### \`coloridentity\` operators

* \`coloridentity:text\` or \`coloridentity<=text\` search for combos within _text_ identity
* \`coloridentity=text\` searches for combos whose identity is exactly _text_
* \`coloridentity<text\` searches for combos within _text_ identity but excludes combos whose identity is exactly _text_
* \`coloridentity>=text\` searches for combos whose identity contains _text_
* \`coloridentity>text\` searches for combos whose identity contains _text_ but is not exactly _text_
* \`coloridentity:number\` or \`coloridentity=number\` searches for combos whose identity has exactly _number_ colors
* \`coloridentity>number\` searches for combos whose identity has more than _number_ colors
* \`coloridentity>=number\` searches for combos whose identity has _number_ or more colors
* \`coloridentity<number\` searches for combos whose identity has fewer than _number_ colors
* \`coloridentity<=number\` searches for combos whose identity has _number_ or fewer colors

### \`coloridentity\` keyword aliases

* \`color\`
* \`colors\`
* \`id\`
* \`identity\`
* \`ids\`
* \`c\`
* \`ci\`

### \`coloridentity\` prefixes

* \`-\` negates the search term
`;

const PREREQUISITES_DESCRIPTION = `
A combo's prerequisites describe the game state required to start the combo.
For example, \`prerequisites:text\`, searches for _text_ in the prerequisites of combos.

> [!WARNING]
> In most cases, this will _not_ search the text of the following "basic" prerequisites found in almost every combo:
> * Mana available
> * Starting card locations
> * Some starting card states (especially those that appear in the same line as the starting location, such as "Clone on the battlefield as a copy of Kiki-Jiki")

> [!WARNING]
> Using this parameter with a string will automatically exclude all variants flagged as EXAMPLES, meaning they don't contain steps and prerequisites.

### \`prerequisites\` operators

* \`prerequisites:text\` searches for combos that contain _text_ in their prerequisites
* \`prerequisites=text\` searches for combos that contain _text_ as their only prerequisite
* \`prerequisites=number\` searches for combos that contain exactly _number_ prerequisites
* \`prerequisites<number\` searches for combos that contain fewer than _number_ prerequisites
* \`prerequisites<=number\` searches for combos that contain _number_ or fewer prerequisites
* \`prerequisites>number\` searches for combos that contain more than _number_ prerequisites
* \`prerequisites>=number\` searches for combos that contain _number_ or more prerequisites

### \`prerequisites\` keyword aliases

* \`prerequisite\`
* \`prereq\`
* \`pre\`

### \`prerequisites\` prefixes

* \`-\` negates the search term
`;

const TEMPLATES_DESCRIPTION = `
You can search for combos that require one or more template cards, which are wildcards for a well-known set of replacements.
For example, \`template:creature\` searches for combos that require a template card with the word "creature" in its name.

### \`template\` operators
* \`template:text\` searches for combos containing a template card whose name contains _text_
* \`template=text\` searches for combos containing a template card whose name is exactly _text_
* \`template<number\` searches for combos containing fewer than _number_ template cards
* \`template<=number\` searches for combos containing _number_ or fewer template cards
* \`template>number\` searches for combos containing more than _number_ template cards
* \`template>=number\` searches for combos containing _number_ or more template cards
* \`template=number\` or \`template:number\` searches for combos containing exactly _number_ template cards

### \`template\` keyword aliases

* \`templates\`

### \`template\` prefixes

* \`all-\` or \`@\` requires that all template cards match the search term (not compatible with number operators)
* \`-\` negates the search term
`;

const STEPS_DESCRIPTION = `
Steps describe how to execute the combo.
For example, \`steps:text\` searches for _text_ in the Steps field.
Use double quotes if your search contains spaces (\`steps:"multiword text"\`).

> [!WARNING]
> Using this parameter with a string will automatically exclude all variants flagged as EXAMPLES, meaning they don't contain steps and prerequisites.

### \`steps\` operators

* \`steps:text\` searches for combos that contain _text_ in their steps
* \`steps=text\` searches for combos that contain _text_ as their only step
* \`steps=number\` searches for combos that contain exactly _number_ steps
* \`steps<number\` searches for combos that contain fewer than _number_ steps
* \`steps<=number\` searches for combos that contain _number_ or fewer steps
* \`steps>number\` searches for combos that contain more than _number_ steps
* \`steps>=number\` searches for combos that contain _number_ or more steps

### \`steps\` keyword aliases

* \`step\`
* \`description\`
* \`desc\`

### \`steps\` prefixes

* \`-\` negates the search term
`;

const RESULTS_DESCRIPTION = `
Results are the effects that occur as a result of completing the combo.
For example, \`results:turns\` searches for combos that result in infinite or near-infinite turns.

### \`results\` operators

* \`results:text\` searches for combos that result in a feature whose name contains _text_
* \`results=text\` searches for combos that result in a feature whose name is exactly _text_
* \`results=number\` earches for combos that result in exactly _number_ features
* \`results<number\` searches for combos that result in fewer than _number_ features
* \`results<=number\` searches for combos that result in _number_ or fewer features
* \`results>number\` searches for combos that result in more than _number_ features
* \`results>=number\` searches for combos that result in _number_ or more features

## \`results\` keyword aliases

* \`result\`

### \`results\` prefixes

* \`all-\` or \`@\` requires that all results match the search term
* \`-\` negates the search term
`;

const SPELLBOOK_ID_DESCRIPTION = `
Commander Spellbook assigns a unique ID to each combo. Use \`spellbookid\` to search by this ID.
For example, \`spellbookid:2120-5329\` searches for a variant whose id is exactly _2120-5329_.

> [!TIP]
> The spellbook ID is a sequence of numbers and dashes found in each combo page's URL.
> You can change this portion of the URL to go directly to any combo page.


### \`spellbookid\` aliases

* \`sid\`

### \`spellbookid\` prefixes

* \`-\` negates the search term
`;

const TAG_DESCRIPTION = `
Combos are tagged based on certain features.
You can search these using \`is:tag\`, which is the only alias and operator supported.

### Supported tags

Some tags are manually added to variants, meaning their support is always a work in progress.
Other tags are applied automatically, so their support is complete and always up-to-date.

#### Automatic tags

* \`preview\`/\`previewed\`/\`spoiler\`/\`spoiled\`: the combo contains an unreleased card
* \`commander\`: the combo requires you to have a commander, so it will not work in most non-Commander formats
* \`featured\`: the combo appears in the feature page, which usually displays combos using cards from a recent or upcoming set
* \`reserved\`: the combo contains at least one card from the Reserved List
* \`hulkline\`/\`meatandeggs\`: the combo is fetchable with [Protean Hulk](https://scryfall.com/search?q=!%22Protean%20Hulk%22)
* \`gamechanger\`/\`game_changer\`: the combo contains at least one card from the official Game Changer list
* \`tutor\`: the combo contains at least one card that can tutor for other cards
* \`extraturn\`/\`extraturns\`: the combo gives you extra turns

#### Manual tags

* \`winning\`/\`win\`/\`gamewinning\`: means that the variant wins the game
* \`lock\`: means that the variant locks your opponents out of taking some actions
* \`mld\`/\`masslanddestruction\`/\`masslanddenial\`: means that the variant destroys or otherwise disables all lands or almost all lands
* \`example\`: means that the variant is an example of another variant, which explains its steps

The support for other manual tags will be added in the future.

<!--
* \`infinite\`: means that the variant contains an infinite loop
* \`risky\`/\`allin\`: means that the variant steps have some chance to fail and result in a possible loss
-->

### \`is\` prefixes

* \`-\` negates the search term
`;

const COMMANDER_DESCRIPTION = `
You can search for combos requiring a specific commander.
For example, \`commander:text\` searches for combos that require a commander whose name contains _text_.

### \`commander\` operators

* \`commander:text\` searches for combos that require a commander whose name contains _text_
* \`commander=text\` searches for combos that require a commander whose name is exactly _text_

### \`commander\` prefixes

- \`-\` negates the search term
`;

const POPULARITY_DESCRIPTION = `
You can filter and later sort combos by their popularity among EDHREC decklists.
The popularity value is the number of decks containing the combo, and is updated regularly.

For example, \`popularity>10000\` searches for combos that are present in more than 10000 decks.

### \`popularity\` operators

* \`popularity:number\` or \`popularity=number\` search for combos found in exactly \`number\` decks
* \`popularity>number\` searches for combos found in more than \`number\` decks
* \`popularity>=number\` searches for combos found in at least \`number\` decks
* \`popularity<number\` searches for combos found in fewer than \`number\` decks
* \`popularity<=number\` searches for combos found in at most \`number\` decks

### \`popularity\` keyword aliases

* \`pop\`
* \`deck\`
* \`decks\`

### \`popularity\` prefixes

* \`-\` negates the search term
`;

const SALT_DESCRIPTION = `
Salt is how unfun a combo is to play against, from 0 (not at all) to 4 (the most).
It works like EDHREC's salt score for cards, except that Commander Spellbook users vote on it for each combo: [cast your votes here](/salt/).

A combo's salt score is the average of the votes cast or changed in the last year, rounded to two decimals.
Combos with too few votes have no score yet, and scores are refreshed every couple of hours, so new votes take a while to count.

For example, \`salt>2.5\` searches for combos whose salt score is greater than 2.5.

> [!NOTE]
> Salt scores can have decimals, like \`salt>=.5\`, from 0 to 4.
> Only combos that have a score match a \`salt\` search term, even a negated one:
> \`salt>=0\` lists every combo with a score, and \`-salt>=3\` lists the ones scoring less than 3.

### \`salt\` operators

* \`salt:number\` or \`salt=number\` searches for combos whose salt score is exactly _number_
* \`salt>number\` searches for combos whose salt score is greater than _number_
* \`salt>=number\` searches for combos whose salt score is _number_ or more
* \`salt<number\` searches for combos whose salt score is less than _number_
* \`salt<=number\` searches for combos whose salt score is _number_ or less

### \`salt\` keyword aliases

* \`saltiness\`

### \`salt\` prefixes

* \`-\` negates the search term

> [!TIP]
> Sort search results by **Salt** to see the saltiest combos first.
`;

const PRICE_DESCRIPTION = `
You can filter combos based on the total price of the cards it contains.
For example, \`price<number\` searches for combos costing less than _number_ US dollars, based on prices from CardKingdom.

> [!NOTE]
> Prices can have decimals, like \`price<2.5\`.

### \`price\` operators

* \`price:number\` or \`price=number\` searches for combos whose price is exactly _number_
* \`price>number\` searches for combos that cost more than _number_
* \`price>=number\` searches for combos that cost at least _number_
* \`price<number\` searches for combos that cost less than _number_
* \`price<=number\` searches for combos that cost at most _number_

### \`price\` keyword aliases and supported stores

* \`usd\`/\`price\`/\`cardkingdom\`: [CardKingdom](https://www.cardkingdom.com/) prices in USD
* \`tcgplayer\`: [TCGPlayer](https://www.tcgplayer.com/) prices in USD
* \`eur\`/\`mkm\`/\`cardmarket\`: [Cardmarket](https://www.cardmarket.com/en/Magic) prices in Euros

For example, \`cardmarket>100\` searches for combos whose component cards cost more than 100€ in total on Cardmarket.

### \`price\` prefixes

* \`-\` negates the search term
`;

const LEGALITY_DESCRIPTION = `
You can limit results to your preferred Magic format with the keyword \`legal\`.
For example, \`legal:format\` searches for combos legal in _format_.
On the other hand, \`banned:format\` searches for combos not legal in _format_
(either because of the format's banlist or its deck construction rules).

> [!NOTE]
> \`banned:format\` is equivalent to \`-legal:format\`.

### Supported formats

* \`commander\`
* \`pauper_commander\` (including combos that use up to one uncommon legendary creatures)
* \`pauper_commander_main\` (only commons)
* \`oathbreaker\`
* \`predh\`
* \`standard_brawl\`
* \`brawl\`
* \`competitive_brawl\`
* \`alchemy\`
* \`vintage\`
* \`legacy\`
* \`modern\`
* \`premodern\`
* \`pioneer\`
* \`standard\`
* \`pauper\`

> [!NOTE]
> Combos requiring a commander are automatically excluded if the legal filter is applied with a non-commander format.
> However, this search may return false results due to other format rules that it does not take into account, such as the number of players in a game.

### \`legal\` keyword aliases

* \`banned:format_name\`: same as \`-legal:format_name\`
* \`format:format_name\`: same as \`legal:format_name\`


### \`legal\` prefixes

* \`-\` negates the search term
`;

const VARIANT_DESCRIPTION = `
You can search for combos that have multiple variants.
For example, \`variants>1\` searches for combos that have more than one variant.

You can also list the variants of a combo, itself included, by its [ID](#spellbook-id).
For example, \`variant:2120-5329\` searches for the variants of the combo whose ID is _2120-5329_, whatever their legality.

> [!NOTE]
> The ID of a combo with a single card is just a number, and needs double quotes: \`variant:"2120"\`.

### \`variants\` operators

* \`variants:id\` or \`variants=id\` searches for the variants of the combo with that _id_
* \`variants=number\` or \`variants:number\` searches for combos that have exactly _number_ variants
* \`variants>number\` searches for combos that have more than _number_ variants
* \`variants>=number\` searches for combos that have _number_ or more variants
* \`variants<number\` searches for combos that have fewer than _number_ variants
* \`variants<=number\` searches for combos that have _number_ or fewer variants

### \`variants\` keyword aliases

* \`variant\`

### \`variants\` prefixes

* \`-\` negates the search term
`;

const BRACKET_DESCRIPTION = `
Commander Spellbook follows the [Commander Brackets](${BRACKET_ARTICLE_URL}) of December 2026:

${COMMANDER_BRACKETS.map(({ bracket, name, philosophy }) => `* **${bracket} · ${name}**: ${philosophy}`).join('\n')}

Every combo gets a [verdict](#bracket-verdicts) for each of the five brackets, from its cards, its results and the other combos its cards make.
Brackets describe expectations rather than strict rules, so the verdicts are a guide: a deck belongs to the bracket whose philosophy it matches, as agreed with the table.

### \`bracket\` operators

The bracket of a combo is the lowest bracket that allows it **or leaves it to a judgement call**.
A combo that is a judgement call in brackets 1–3 and allowed from bracket 4 is in bracket 1, and its page tells the judgement calls apart.

* \`bracket:number\` or \`bracket=number\` searches for combos in bracket _number_
* \`bracket>number\` searches for combos in a bracket higher than _number_
* \`bracket>=number\` searches for combos in bracket _number_ or higher
* \`bracket<number\` searches for combos in a bracket lower than _number_
* \`bracket<=number\` searches for combos in bracket _number_ or lower, which they fit at least as a judgement call

Combos that no bracket allows, such as combos with banned cards, have no bracket and match none of these searches.

### \`bracket\` keyword aliases

* \`brackets\`
* \`b\`

### \`bracket\` prefixes

* \`-\` negates the search term

### Bracket verdicts

Each bracket gets one of three verdicts:

* **Allowed**: nothing in the combo goes against the bracket
* **Judgement call**: the combo may or may not fit, depending on the deck and the table
* **Not allowed**: something in the combo goes against the bracket

A verdict is the worst one any reason gives the bracket. The page of each combo lists its reasons with the brackets each one rules out or leaves to a judgement call, and [How We Classify Brackets](/brackets/) explains each of them in full:

${Object.entries(BRACKET_RULES)
  .map(([rule, { title, description }]) => `* [**${title}**](${bracketGuidePath(rule)}): ${description}`)
  .join('\n')}

> [!NOTE]
> Bracket tags such as Ruthless or Spicy were replaced by these verdicts. A search for an old tag is turned into a search for the bracket it used to be searchable as.
`;

const BOOLEAN_OPERATORS_DESCRIPTION = `
Every search term described in this guide can be combined with the others using the boolean operators \`AND\` and \`OR\`,
and grouped with parentheses, so you can describe exactly which combos you are looking for.
For example, \`kiki OR splinter\` searches for combos that contain a card with the word "kiki" in the name,
a card with the word "splinter" in the name, or both.

Writing two terms one after the other combines them with \`AND\`, so \`ci:temur cards<=2\` and \`ci:temur AND cards<=2\` are the same search.

> [!NOTE]
> Like the rest of the syntax, boolean operators are case insensitive: \`AND\`, \`and\` and \`And\` all behave the same way, and so do \`OR\`, \`or\` and \`Or\`.

### Boolean operators

* \`AND\` matches combos that satisfy both terms
* \`OR\` matches combos that satisfy either term, or both
* \`(\` and \`)\` group several terms so that they count as a single term

### Boolean operator aliases

* \`AND\` can be written as \`&&\` or \`&\`, or omitted entirely: \`type:instant && result:"Infinite turns"\`
* \`OR\` can be written as \`||\` or \`|\`: \`keyword:cascade | keyword:storm\`

### Precedence

\`AND\` binds more tightly than \`OR\`, so \`result:"Infinite turns" OR result:"Infinite mana" AND cards<=2\`
searches for combos that result in infinite turns, plus the two-card combos that result in infinite mana.
Use parentheses whenever you want the other grouping:
\`(result:"Infinite turns" OR result:"Infinite mana") AND cards<=2\` searches for two-card combos that result in either.

### Negation

There is no \`NOT\` operator: negation is always the \`-\` prefix described in the introduction.
To negate a whole expression rather than a single term, wrap it in parentheses and prefix the group with \`-\`.
For example, \`cards<=2 -(is:mld OR is:lock)\` searches for two-card combos that neither destroy all lands nor lock your opponents out.

> [!TIP]
> Negating a group flips it inside out: \`-(kiki OR splinter)\` excludes every combo containing either card,
> while \`-(kiki AND splinter)\` only excludes the combos containing both of them.

### Nesting

A group can contain other groups, with no limit to how deeply they are nested, so arbitrarily complex expressions are possible.
For example, \`(ci:temur OR ci:jeskai) AND (cards<=2 OR (result:"Infinite mana" AND -is:mld))\` searches for combos
within the Temur or Jeskai color identity that either use at most two cards, or result in infinite mana without destroying all lands.

> [!WARNING]
> A parenthesis always opens or closes a group, so it cannot appear unescaped inside a search term.
> Card names containing parentheses must be quoted, as in \`card:"Erase (Not the Urza's Legacy One)"\`.
`;

const SyntaxGuide: React.FC = () => {
  return (
    <>
      <SpellbookHead
        title="Commander Spellbook: Syntax Guide"
        description="Browse our search syntax for advanced EDH combo queries."
      />
      <div className={styles.syntaxGuideContainer}>
        <div className="container pt-6 mb-6">
          <ArtCircle cardName="Goblin Guide" className="m-auto md:block hidden" />
          <h1 className="heading-title">Syntax Guide</h1>
          <p className="text-center">A variety of parameters can be used to search for combos.</p>
        </div>

        <div className="border-b-2 border-gray-400 w-full">
          <div className="container pb-6">
            <div className="button-group flex flex-col md:flex-row md:flex-wrap">
              {DATA.sections.map((section) => (
                <Link key={section.id} href={`#${section.id}`} className="button grow text-center md:w-1/4">
                  <div>
                    <Icon name={section.icon} /> {section.text}
                  </div>
                </Link>
              ))}
            </div>

            <SyntaxMarkdown>{INTRODUCTION}</SyntaxMarkdown>
          </div>
        </div>
        <div>
          <SearchGuide headingCardName="Peek" snippets={DATA.cardSnippets} heading="Cards" icon="signature">
            <SyntaxMarkdown>{CARDS_DESCRIPTION}</SyntaxMarkdown>
          </SearchGuide>

          <SearchGuide
            headingCardName="Mirror Entity"
            snippets={DATA.cardTypeSnippets}
            heading="Card Type"
            icon="seedling"
          >
            <SyntaxMarkdown>{CARD_TYPE_DESCRIPTION}</SyntaxMarkdown>
          </SearchGuide>

          <SearchGuide
            headingCardName="Alexander Clamilton"
            snippets={DATA.cardOracleTextSnippets}
            heading="Card Oracle Text"
            icon="fileLines"
          >
            <SyntaxMarkdown>{CARD_ORACLE_TEXT_DESCRIPTION}</SyntaxMarkdown>
          </SearchGuide>

          <SearchGuide
            headingCardName="Brazen Borrower"
            snippets={DATA.cardKeywordsSnippets}
            heading="Card Keywords"
            icon="key"
          >
            <SyntaxMarkdown>{CARD_KEYWORDS_DESCRIPTION}</SyntaxMarkdown>
          </SearchGuide>

          <SearchGuide
            headingCardName="Treasure"
            snippets={DATA.cardManaValueSnippets}
            heading="Card Mana Value"
            icon="coins"
          >
            <SyntaxMarkdown>{CARD_MANA_VALUE_DESCRIPTION}</SyntaxMarkdown>
          </SearchGuide>

          <SearchGuide
            headingCardName="Tarmogoyf"
            snippets={DATA.cardCharacteristicSnippets}
            heading="Card Power / Toughness / Loyalty"
            icon="fist"
          >
            <SyntaxMarkdown>{CARD_POWER_TOUGHNESS_LOYALTY_DESCRIPTION}</SyntaxMarkdown>
          </SearchGuide>

          <SearchGuide
            heading="Card Color"
            snippets={DATA.cardColorSnippets}
            headingCardName="Chromatic Lantern"
            icon="pentagon"
          >
            <SyntaxMarkdown>{CARD_COLOR_DESCRIPTION}</SyntaxMarkdown>
          </SearchGuide>

          <SearchGuide
            heading="Card Produced Mana"
            snippets={DATA.cardProducedManaSnippets}
            headingCardName="Birds of Paradise"
            icon="droplet"
          >
            <SyntaxMarkdown>{CARD_PRODUCED_MANA_DESCRIPTION}</SyntaxMarkdown>
          </SearchGuide>

          <SearchGuide
            heading="Card Oracle Tags"
            snippets={DATA.cardOracleTagSnippets}
            headingCardName="Oracle of Mul Daya"
            icon="tag"
          >
            <SyntaxMarkdown>{CARD_ORACLE_TAGS_DESCRIPTION}</SyntaxMarkdown>
          </SearchGuide>

          <SearchGuide
            heading="Card Oracle ID"
            snippets={DATA.cardOracleIdSnippets}
            headingCardName="Oracle's Vault"
            icon="hashtag"
          >
            <SyntaxMarkdown>{CARD_ORACLE_ID_DESCRIPTION}</SyntaxMarkdown>
          </SearchGuide>

          <SearchGuide
            heading="Color Identity"
            icon="palette"
            headingCardName="Fist of Suns"
            snippets={DATA.colorIdentitySnippets}
          >
            <SyntaxMarkdown>{COLOR_IDENTITY_DESCRIPTION}</SyntaxMarkdown>
          </SearchGuide>

          <SearchGuide
            heading="Prerequisites"
            icon="listCheck"
            headingCardName="Long-Term Plans"
            snippets={DATA.prerequisiteSnippets}
          >
            <SyntaxMarkdown>{PREREQUISITES_DESCRIPTION}</SyntaxMarkdown>
          </SearchGuide>

          <SearchGuide
            heading="Templates"
            icon="template"
            headingCardName="Exchange of Words"
            snippets={DATA.templateSnippets}
          >
            <SyntaxMarkdown>{TEMPLATES_DESCRIPTION}</SyntaxMarkdown>
          </SearchGuide>

          <SearchGuide icon="listOl" heading="Steps" headingCardName="The Grand Calcutron" snippets={DATA.stepSnippets}>
            <SyntaxMarkdown>{STEPS_DESCRIPTION}</SyntaxMarkdown>
          </SearchGuide>

          <SearchGuide
            icon="infinity"
            heading="Results"
            headingCardName="Revel in Riches"
            snippets={DATA.resultSnippets}
          >
            <SyntaxMarkdown>{RESULTS_DESCRIPTION}</SyntaxMarkdown>
          </SearchGuide>

          <SearchGuide
            heading="Spellbook ID"
            icon="fingerprint"
            headingCardName="Fractured Identity"
            snippets={DATA.idSnippets}
          >
            <SyntaxMarkdown>{SPELLBOOK_ID_DESCRIPTION}</SyntaxMarkdown>
          </SearchGuide>

          <SearchGuide heading="Tags" icon="tags" headingCardName="Goblin Guide" snippets={DATA.tagSnippets}>
            <SyntaxMarkdown>{TAG_DESCRIPTION}</SyntaxMarkdown>
          </SearchGuide>

          <SearchGuide
            heading="Commander"
            icon="commandZone"
            headingCardName="Kenrith, the Returned King"
            snippets={DATA.commanderSnippets}
          >
            <SyntaxMarkdown>{COMMANDER_DESCRIPTION}</SyntaxMarkdown>
          </SearchGuide>

          <SearchGuide
            heading="Popularity"
            icon="arrowUpRightDots"
            headingCardName="Korvold, Fae-Cursed King"
            snippets={DATA.popularitySnippets}
          >
            <SyntaxMarkdown>{POPULARITY_DESCRIPTION}</SyntaxMarkdown>
          </SearchGuide>

          <SearchGuide icon="salt" heading="Salt" headingCardName="Armageddon" snippets={DATA.saltSnippets}>
            <SyntaxMarkdown>{SALT_DESCRIPTION}</SyntaxMarkdown>
          </SearchGuide>

          <SearchGuide
            icon="dollarSign"
            heading="Price"
            headingCardName="Smothering Tithe"
            snippets={DATA.priceSnippets}
          >
            <SyntaxMarkdown>{PRICE_DESCRIPTION}</SyntaxMarkdown>
          </SearchGuide>

          <SearchGuide
            heading="Legality"
            icon="scaleBalanced"
            headingCardName="Leovold, Emissary of Trest"
            snippets={DATA.legalitySnippets}
          >
            <SyntaxMarkdown>{LEGALITY_DESCRIPTION}</SyntaxMarkdown>
          </SearchGuide>

          <SearchGuide
            heading="Variants"
            icon="copy"
            headingCardName="Phantasmal Image"
            snippets={DATA.variantsSnippets}
          >
            <SyntaxMarkdown>{VARIANT_DESCRIPTION}</SyntaxMarkdown>
          </SearchGuide>

          <SearchGuide
            heading="Bracket"
            icon="bracket"
            headingCardName="Baron Von Count"
            snippets={DATA.bracketSnippets}
          >
            <SyntaxMarkdown>{BRACKET_DESCRIPTION}</SyntaxMarkdown>
          </SearchGuide>

          <SearchGuide
            heading="Boolean Operators"
            icon="code"
            headingCardName="Split Decision"
            snippets={DATA.booleanOperatorSnippets}
          >
            <SyntaxMarkdown>{BOOLEAN_OPERATORS_DESCRIPTION}</SyntaxMarkdown>
          </SearchGuide>
        </div>
      </div>
    </>
  );
};

export default SyntaxGuide;
