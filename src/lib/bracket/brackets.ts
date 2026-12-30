import pluralize from 'pluralize';
import { BracketReason, BracketVerdict, RuleEnum, VerdictEnum } from '@space-cow-media/spellbook-client';
import { formatList } from 'lib/seo';

export interface CommanderBracket {
  bracket: number;
  name: string;
  philosophy: string;
}

/* The brackets of the Commander Brackets Beta update of December 14, 2026. */
export const COMMANDER_BRACKETS: CommanderBracket[] = [
  { bracket: 1, name: 'Exhibition', philosophy: 'Theme first, with the rules the table agrees on' },
  { bracket: 2, name: 'Battlecruiser', philosophy: 'Traditional, incremental games with little early pressure' },
  { bracket: 3, name: 'Clash', philosophy: 'More disruption, consistency and power, with the first Game Changers' },
  { bracket: 4, name: 'High-Power', philosophy: 'Explosive, well-tuned decks with most restrictions lifted' },
  { bracket: 5, name: 'Unlimited', philosophy: 'Maximum power, cEDH included' },
];

export const BRACKET_ARTICLE_URL =
  'https://magic.wizards.com/en/news/announcements/commander-brackets-beta-update-december-14-2026';

export const GAME_CHANGER_CATEGORIES: Record<string, string> = {
  disruption: 'Disruption',
  tutor: 'Tutors',
  advantage: 'Resource Advantage',
  fastmana: 'Permanent Fast Mana',
  combo: 'Combo Pieces',
};

export function gameChangerCategoryNames(categories: string[]): string[] {
  return categories.map((category) => GAME_CHANGER_CATEGORIES[category] ?? category);
}

export function commanderBracket(bracket: number): CommanderBracket | undefined {
  return COMMANDER_BRACKETS.find((commanderBracket) => commanderBracket.bracket === bracket);
}

/* Consecutive brackets are joined into ranges: 1, 2, 3 and 5 make "1–3 and 5". */
export function formatBrackets(brackets: number[]): string {
  const sorted = [...new Set(brackets)].sort((a, b) => a - b);
  const ranges: string[] = [];
  let start = 0;
  for (let index = 1; index <= sorted.length; index++) {
    if (index === sorted.length || sorted[index] !== sorted[index - 1] + 1) {
      const first = sorted[start];
      const last = sorted[index - 1];
      ranges.push(first === last ? `${first}` : `${first}–${last}`);
      start = index;
    }
  }
  return formatList(ranges);
}

export function bracketList(brackets: number[]): string {
  return `${pluralize('bracket', new Set(brackets).size)} ${formatBrackets(brackets)}`;
}

function bracketsWith(verdicts: BracketVerdict[], verdict: VerdictEnum): number[] {
  return verdicts
    .filter((bracketVerdict) => bracketVerdict.verdict === verdict)
    .map((bracketVerdict) => bracketVerdict.bracket)
    .sort((a, b) => a - b);
}

export interface BracketHeadline {
  bracket?: CommanderBracket;
  judgementCalls: number[];
}

/* The lowest allowed bracket leads: a combo that is a judgement call in brackets 1–3 and allowed from bracket 4 reads
   as bracket 4, with the judgement calls beside it, rather than as bracket 1. */
export function bracketHeadline(verdicts: BracketVerdict[]): BracketHeadline {
  const allowed = bracketsWith(verdicts, VerdictEnum.Allowed);
  const judgementCalls = bracketsWith(verdicts, VerdictEnum.JudgementCall);
  const lead = allowed[0] ?? judgementCalls[0];
  return {
    bracket: lead === undefined ? undefined : commanderBracket(lead),
    judgementCalls: judgementCalls.filter((bracket) => bracket !== lead),
  };
}

export function judgementCallText(judgementCalls: number[]): string {
  const count = new Set(judgementCalls).size;
  return `${pluralize('Bracket', count)} ${formatBrackets(judgementCalls)} ${count > 1 ? 'are' : 'is'} a judgement call`;
}

export function bracketHeadlineText(verdicts: BracketVerdict[]): string {
  const { bracket, judgementCalls } = bracketHeadline(verdicts);
  if (!bracket) {
    return 'Not allowed in any bracket';
  }
  const lead = `Bracket ${bracket.bracket} (${bracket.name})`;
  return judgementCalls.length ? `${lead}, ${judgementCallText(judgementCalls).toLowerCase()}` : lead;
}

export function summarizeVerdicts(verdicts: BracketVerdict[]): string {
  const allowed = bracketsWith(verdicts, VerdictEnum.Allowed);
  const judgementCalls = bracketsWith(verdicts, VerdictEnum.JudgementCall);
  const notAllowed = bracketsWith(verdicts, VerdictEnum.NotAllowed);
  if (!allowed.length && !judgementCalls.length) {
    return 'Not allowed in any bracket.';
  }
  const parts = [
    allowed.length ? `Allowed in ${bracketList(allowed)}` : '',
    judgementCalls.length ? `a judgement call in ${bracketList(judgementCalls)}` : '',
    notAllowed.length ? `not allowed in ${bracketList(notAllowed)}` : '',
  ].filter(Boolean);
  const sentence = parts.join(', ');
  return `${sentence.charAt(0).toUpperCase()}${sentence.slice(1)}.`;
}

export type ReasonBrackets = Pick<BracketReason, 'notAllowed' | 'judgementCall'>;

export function reasonBracketsText(reason: ReasonBrackets): string {
  return [
    reason.notAllowed.length ? `Not allowed in ${bracketList(reason.notAllowed)}` : '',
    reason.judgementCall.length
      ? `${reason.notAllowed.length ? 'a' : 'A'} judgement call in ${bracketList(reason.judgementCall)}`
      : '',
  ]
    .filter(Boolean)
    .join(', ');
}

export function reasonVerdict(reason: ReasonBrackets, bracket: number): VerdictEnum {
  if (reason.notAllowed.includes(bracket)) {
    return VerdictEnum.NotAllowed;
  }
  return reason.judgementCall.includes(bracket) ? VerdictEnum.JudgementCall : VerdictEnum.Allowed;
}

export function reasonVerdictText(reason: BracketReason, bracket: number): string {
  switch (reasonVerdict(reason, bracket)) {
    case VerdictEnum.NotAllowed:
      return `Not allowed in bracket ${bracket}`;
    case VerdictEnum.JudgementCall:
      return `A judgement call in bracket ${bracket}`;
    default:
      return `No effect on bracket ${bracket}`;
  }
}

export interface BracketDetails {
  bracket: CommanderBracket;
  verdict?: VerdictEnum;
  /* the reasons that give the bracket its verdict */
  deciding: BracketReason[];
  /* judgement calls that a bracket ruled out by other reasons would still face */
  judgementCalls: BracketReason[];
}

export function bracketDetails(
  bracket: CommanderBracket,
  verdicts: BracketVerdict[],
  reasons: BracketReason[],
): BracketDetails {
  const verdict = verdicts.find((bracketVerdict) => bracketVerdict.bracket === bracket.bracket)?.verdict;
  const sorted = sortReasons(reasons);
  const withVerdict = (wanted: VerdictEnum) =>
    sorted.filter((reason) => reasonVerdict(reason, bracket.bracket) === wanted);
  return {
    bracket,
    verdict,
    deciding: verdict && verdict !== VerdictEnum.Allowed ? withVerdict(verdict) : [],
    judgementCalls: verdict === VerdictEnum.NotAllowed ? withVerdict(VerdictEnum.JudgementCall) : [],
  };
}

export function bracketVerdictText(verdict?: VerdictEnum): string {
  switch (verdict) {
    case VerdictEnum.NotAllowed:
      return 'Not allowed, because of';
    case VerdictEnum.JudgementCall:
      return 'A judgement call, because of';
    case VerdictEnum.Allowed:
      return 'Allowed: nothing goes against it';
    default:
      return 'Not estimated yet';
  }
}

export interface BracketRule {
  title: string;
  description: string;
}

export function bracketGuidePath(rule: string): string {
  return `/brackets/#${rule}`;
}

export const BRACKET_RULES: Record<RuleEnum, BracketRule> = {
  [RuleEnum.BannedCards]: {
    title: 'Banned cards',
    description: 'Cards on the Commander banned list.',
  },
  [RuleEnum.MassLandDenial]: {
    title: 'Mass land denial',
    description: 'Cards or combos that destroy, exile or lock down many lands.',
  },
  [RuleEnum.UnlikelyMassLandDenial]: {
    title: 'Unlikely mass land denial',
    description:
      "Mass land denial that is unlikely to happen, such as one that only comes from a planeswalker's ultimate ability.",
  },
  [RuleEnum.TooManyGameChangers]: {
    title: 'Too many Game Changers',
    description: 'More cards from the official Game Changers list than most brackets allow.',
  },
  [RuleEnum.TooManyFastManaGameChangers]: {
    title: 'Too many fast mana Game Changers',
    description: 'More Game Changers in the Permanent Fast Mana category than most brackets allow.',
  },
  [RuleEnum.FastManaGameChangers]: {
    title: 'Fast mana Game Changers',
    description: 'Game Changers in the Permanent Fast Mana category.',
  },
  [RuleEnum.ManyGameChangers]: {
    title: 'Many Game Changers',
    description: 'More than a few cards from the official Game Changers list.',
  },
  [RuleEnum.GameChangers]: {
    title: 'Game Changers',
    description: 'A few cards from the official Game Changers list, none of them Permanent Fast Mana.',
  },
  [RuleEnum.ExtraTurnCards]: {
    title: 'Extra turn cards',
    description: 'Two or more copies of extra turn cards, a sign of planning to take multiple extra turns.',
  },
  [RuleEnum.UnlikelyExtraTurns]: {
    title: 'Unlikely extra turns',
    description:
      "Extra turns that are unlikely to happen, such as ones that only come from a planeswalker's ultimate ability.",
  },
  [RuleEnum.InfiniteExtraTurns]: {
    title: 'Extra turns result',
    description: 'A combo that takes infinite extra turns.',
  },
  [RuleEnum.ControlAllOpponents]: {
    title: 'Control all opponents',
    description: 'A combo that lets you control all your opponents.',
  },
  [RuleEnum.ControlSomeOpponents]: {
    title: 'Control some opponents',
    description: 'A combo that lets you control some of your opponents.',
  },
  [RuleEnum.Lock]: {
    title: 'Lock',
    description: 'A combo that stops your opponents from taking relevant game actions.',
  },
  [RuleEnum.SkipTurns]: {
    title: 'Skips all turns',
    description: 'A combo that skips many turns.',
  },
  [RuleEnum.TwoCardCombo]: {
    title: 'Two-card combo',
    description: 'Two cards that win or end the game together.',
  },
  [RuleEnum.WinFromHand]: {
    title: 'Abrupt win',
    description:
      'A combo that wins with every piece in hand, in the command zone or in the library, without notable prerequisites.',
  },
  [RuleEnum.ContextualTwoCardCombo]: {
    title: 'Contextual two-card combo',
    description:
      'Two cards that win or end the game only in some contexts: they need a notable prerequisite, or what they produce matters only in some decks.',
  },
  [RuleEnum.ThreeCardComboWithCommander]: {
    title: 'Three-card combo with commander',
    description:
      'Two cards and a third one that is or can be the commander or companion, always at hand in the command zone or outside the game. The official guidance counts the commander as a card, though not every player does.',
  },
  [RuleEnum.ThreeCardComboWithLibraryCard]: {
    title: 'Two-card combo with cards in library',
    description: 'Two cards and one or more others that can all start in the library.',
  },
  [RuleEnum.ContextualWinFromHand]: {
    title: 'Contextual abrupt win',
    description:
      'A combo that wins from hand only in some contexts: it needs a notable prerequisite, or what it produces matters only in some decks.',
  },
  [RuleEnum.WinFromOnePermanent]: {
    title: 'Win from one permanent',
    description: 'A combo that wins, in every context or only in some, once a single permanent is on the battlefield.',
  },
};

function severity(reason: BracketReason): number {
  return Math.max(0, ...reason.notAllowed) * 10 + Math.max(0, ...reason.judgementCall);
}

/* The reasons that rule out the most brackets come first. */
export function sortReasons(reasons: BracketReason[]): BracketReason[] {
  return [...reasons].sort((a, b) => severity(b) - severity(a));
}
