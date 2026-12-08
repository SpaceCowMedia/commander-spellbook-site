import type { Variant } from '@space-cow-media/spellbook-client';
import type { Input, Outcome } from './shared/calculator';
import { formatNumber, plural } from './shared/format';
import { OPPONENT_LIFE, choiceInput, numberInput } from './shared/inputs';
import { deaths, killedHeadline, lifeOutcome, tableVerdict } from './shared/outcomes';
import { defineWidget } from './shared/widget';
import { clonesOf } from './parse/clones';
import { prerequisites, says, shortName, toNumber, uses } from './parse/variant';

const PRISMABASHER = 'Prismabasher';
const PRISMABASHER_POWER = 6;
const MOST_COLORS = 5;
const COMMANDER_DAMAGE = 21;

/* What attacks: Prismabasher, or a clone of it, with myriad, at one opponent, and its copies at the others */
export interface Swarm {
  /* the myriad triggers, each making a copy at every other opponent: the waves of copies */
  waves: number;
  /* the Vivid triggers of each copy */
  vivid: number;
  /* the colors among your permanents: each Vivid trigger gives as many creatures +X/+X, X being as many */
  colors: number;
  /* another creature attacking the same opponent, and whether it is your commander */
  companion?: { power: number; commander: boolean };
}

export interface Opponent {
  life: number;
  /* the toughness of the creatures they block with, added up: trample only has to get past that much */
  blockers: number;
}

/* The attackers at the opponent Prismabasher itself attacks, and their power */
function homeAttack({ companion }: Swarm): { attackers: number; power: number } {
  return companion
    ? { attackers: 2, power: PRISMABASHER_POWER + companion.power }
    : { attackers: 1, power: PRISMABASHER_POWER };
}

/* The +X/+Xs some opponents' attackers need: those at the opponent Prismabasher itself attacks, of which
   `attackers` take one from each trigger, and those at each other opponent, where the copies go. */
interface Claims {
  home?: { boosts: number; attackers: number };
  others: number[];
}

/* The most +X/+Xs that `home` attackers at the opponent Prismabasher attacks, there from the start, and
   the copies at `others` other opponents can take between them. Each wave of copies brings its Vivid
   triggers, and each trigger gives one +X/+X to X different creatures already there: the first wave
   finds the fewest. */
export function reach({ waves, vivid, colors }: Swarm, opponents: number, home: number, others: number): number {
  const triggers = vivid * (opponents - 1);
  let boosts = 0;
  for (let wave = 1; wave <= waves; wave++) {
    boosts += triggers * Math.min(colors, home + wave * others);
  }
  return boosts;
}

/* What is left of the +X/+Xs once the claims are met, where it's tightest, and negative when they can't
   all be. By max-flow min-cut the claims are met when no group of them asks for more than its attackers
   can take, and of groups that look alike, the one asking the most is the tightest. With a newcomer
   counted in each group, the most +X/+Xs the newcomer can get on top of the claims. */
function slack(swarm: Swarm, opponents: number, claims: Claims, newcomer?: 'home' | 'other'): number {
  const others = [...claims.others].sort((a, b) => b - a);
  const joining = newcomer === 'home' ? homeAttack(swarm).attackers : 0;
  let tightest = Infinity;
  for (const home of claims.home ? [undefined, claims.home] : [undefined]) {
    let asked = home?.boosts ?? 0;
    for (let count = 0; count <= others.length; count++) {
      asked += count > 0 ? others[count - 1] : 0;
      const attackers = (home?.attackers ?? 0) + joining;
      const reached = reach(swarm, opponents, attackers, count + (newcomer === 'other' ? 1 : 0));
      tightest = Math.min(tightest, reached - asked);
    }
  }
  return tightest;
}

/* The +X/+Xs for attackers with `power` between them to deal `damage` past the blockers */
const boostsFor = (damage: number, power: number, blockers: number, colors: number) =>
  Math.max(0, Math.ceil((damage + blockers - power) / colors));

/* How the opponent Prismabasher attacks dies, if it does: to the damage of `attackers` of its creatures,
   or to the companion's alone, as a commander dealing 21 */
interface HomeKill {
  boosts: number;
  attackers: number;
  commander: boolean;
}

export interface Attack {
  /* the opponent Prismabasher attacks, by its place in the list: the copies go to the others */
  home: number;
  /* the +X/+Xs for the attackers at each opponent: the companion's alone at one dying to commander damage */
  boosts: number[];
  outcomes: Outcome[];
}

/* Where the +X/+Xs go with Prismabasher attacking `home`: first to kill the opponents that need the
   fewest, as many as they can, then the rest of them to the survivors, the nearest to dying first. */
function attackAt(
  opponents: Opponent[],
  swarm: Swarm,
  home: number,
  kill?: HomeKill,
): (Attack & { left: number }) | undefined {
  const count = opponents.length;
  const claims: Claims = { ...(kill && { home: kill }), others: [] };
  if (slack(swarm, count, claims) < 0) {
    return undefined;
  }
  const power = (index: number) => (index !== home ? swarm.waves * PRISMABASHER_POWER : homeAttack(swarm).power);
  const need = (index: number) =>
    boostsFor(opponents[index].life, power(index), opponents[index].blockers, swarm.colors);
  const byNeed = (indices: number[]) => indices.sort((a, b) => need(a) - need(b));
  const others = byNeed(opponents.map((_, index) => index).filter((index) => index !== home));
  const boosts = opponents.map(() => 0);
  const outcomes: Outcome[] = opponents.map(() => ({ tone: 'good', text: 'Dies' }));
  if (kill) {
    boosts[home] = kill.boosts;
    if (kill.commander) {
      outcomes[home] = { tone: 'good', text: 'Dies to commander' };
    }
  }
  let killed = 0;
  let left = 0;
  for (const index of others) {
    const more = [...claims.others, need(index)];
    if (slack(swarm, count, { ...claims, others: more }) < 0) {
      break;
    }
    claims.others = more;
    boosts[index] = need(index);
    killed++;
  }
  for (const index of byNeed([...(kill ? [] : [home]), ...others.slice(killed)])) {
    boosts[index] = slack(swarm, count, claims, index === home ? 'home' : 'other');
    if (index === home) {
      claims.home = { boosts: boosts[index], attackers: homeAttack(swarm).attackers };
    } else {
      claims.others.push(boosts[index]);
    }
    const { life, blockers } = opponents[index];
    const remaining = life - Math.max(0, power(index) + swarm.colors * boosts[index] - blockers);
    outcomes[index] = lifeOutcome(remaining);
    left += remaining;
  }
  return { home, boosts, outcomes, left };
}

/* Who dies, with the opponent Prismabasher attacks and the +X/+Xs placed to kill the most. Of the
   attacks that kill as many, the one leaving the survivors the least life wins, then the one spending
   the fewest +X/+Xs, then the one at the opponent first in the list. */
export function bestAttack(opponents: Opponent[], swarm: Swarm): Attack {
  const { attackers, power } = homeAttack(swarm);
  const score = ({ boosts, outcomes, left }: Attack & { left: number }) => ({
    kills: deaths(outcomes),
    left,
    spent: boosts.reduce((sum, each) => sum + each, 0),
  });
  const beats = (a: ReturnType<typeof score>, b: ReturnType<typeof score>) =>
    a.kills !== b.kills ? a.kills > b.kills : a.left !== b.left ? a.left < b.left : a.spent < b.spent;
  let best: { attack: Attack; score: ReturnType<typeof score> } | undefined;
  opponents.forEach(({ life, blockers }, home) => {
    const kills: (HomeKill | undefined)[] = [
      undefined,
      { boosts: boostsFor(life, power, blockers, swarm.colors), attackers, commander: false },
      ...(swarm.companion?.commander
        ? [
            {
              boosts: boostsFor(COMMANDER_DAMAGE, swarm.companion.power, blockers, swarm.colors),
              attackers: 1,
              commander: true,
            },
          ]
        : []),
    ];
    for (const kill of kills) {
      const attack = attackAt(opponents, swarm, home, kill);
      if (attack && (!best || beats(score(attack), best.score))) {
        best = { attack: { home, boosts: attack.boosts, outcomes: attack.outcomes }, score: score(attack) };
      }
    }
  });
  return best!.attack;
}

/* Reading the combo: what gives Prismabasher myriad, which trigger doublers count, and what is
   attacking with it. */

/* A creature as trigger doublers see it */
interface Creature {
  types: string[];
  legendary: boolean;
}

const PRISMABASHER_CREATURE: Creature = { types: ['Elemental'], legendary: false };

/* Cards that give Prismabasher myriad: once, or once each time the trigger of the creature giving it
   triggers */
const MYRIAD: Record<string, Creature | null> = {
  'Mass of Mysteries': { types: ['Elemental'], legendary: true },
  'Ironwill Forger': { types: ['Orc', 'Artificer'], legendary: false },
  'Blade of Selves': null,
  'Legion Loyalty': null,
  'Corporeal Projection': null,
};

/* Clones that enter as a copy of Prismabasher with myriad, and attack in its place */
const MYRIAD_CLONES = ['Auton Soldier'];

/* What makes a triggered ability trigger: a creature attacking, a permanent entering, or anything else,
   like the beginning of combat */
type Cause = 'attacking' | 'entering' | 'other';

/* The cards that make an ability trigger an additional time, and the abilities they do it for */
const DOUBLERS: Record<string, (of: Creature, cause: Cause) => boolean> = {
  'Twinflame Travelers': (of) => of.types.includes('Elemental'),
  /* its chosen type being one of Prismabasher's */
  'Roaming Throne': (of) => of.types.some((type) => PRISMABASHER_CREATURE.types.includes(type)),
  'Annie Joins Up': (of) => of.legendary,
  'Isshin, Two Heavens as One': (_, cause) => cause === 'attacking',
  'Wulfgar of Icewind Dale': (_, cause) => cause === 'attacking',
  /* chosen Mardu */
  'Windcrag Siege': (_, cause) => cause === 'attacking',
  'Elesh Norn, Mother of Machines': (_, cause) => cause === 'entering',
  Panharmonicon: (_, cause) => cause === 'entering',
  'Yarok, the Desecrated': (_, cause) => cause === 'entering',
  'Starfield Vocalist': (_, cause) => cause === 'entering',
  'Virtue of Knowledge': (_, cause) => cause === 'entering',
};

/* The colors of the permanents the combo can use, Prismabasher's clones being green as it is */
const COLORS: Record<string, string> = {
  [PRISMABASHER]: 'G',
  'Mass of Mysteries': 'WUBRG',
  'Ironwill Forger': 'W',
  'Legion Loyalty': 'W',
  'Twinflame Travelers': 'UR',
  'Annie Joins Up': 'RGW',
  'Isshin, Two Heavens as One': 'RWB',
  'Wulfgar of Icewind Dale': 'RG',
  'Windcrag Siege': 'RW',
  'Elesh Norn, Mother of Machines': 'W',
  'Yarok, the Desecrated': 'BGU',
  'Starfield Vocalist': 'U',
  'Virtue of Knowledge': 'U',
};

/* Creatures that attack the same opponent as Prismabasher, with trample too */
const COMPANIONS: Record<string, { power: number; legendary: boolean }> = {
  'Mass of Mysteries': { power: 5, legendary: true },
};

function doublersOf(variant: Variant, of: Creature, cause: Cause): string[] {
  return Object.entries(DOUBLERS)
    .filter(([name, doubles]) => uses(variant, name) && doubles(of, cause))
    .map(([name]) => name);
}

/* The colors among permanents you control that prerequisites ask for, like "five colors" */
function statedColors(variant: Variant): number | undefined {
  const stated = prerequisites(variant)
    .filter((sentence) => /\bpermanents?\b/i.test(sentence))
    .map((sentence) => sentence.match(/\b(\w+) (?:different )?colors\b/i))
    .find((match) => match !== null);
  const colors = stated ? toNumber(stated[1]) : NaN;
  return Number.isNaN(colors) ? undefined : colors;
}

const timesWord = (count: number) => (count === 1 ? 'once' : count === 2 ? 'twice' : `${formatNumber(count)} times`);

/* A, B and C */
const listOf = (items: string[]) =>
  items.length > 1 ? `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}` : (items[0] ?? '');

const BLOCKERS = numberInput('blockers', "Blockers' toughness", 0, {
  hint: 'Added up: trample carries the rest over.',
});

/* Prismabasher, or a clone of it, gets myriad, and its copies attacking the other opponents each
   trigger Vivid, giving the attackers +X/+X. */
export const prismabasherMyriad = defineWidget('prismabasher-myriad', {
  detect(variant) {
    if (!uses(variant, PRISMABASHER) || !says(variant, /\bmyriad\b/i)) {
      return undefined;
    }
    const clone = clonesOf(variant, PRISMABASHER)
      .map(({ name }) => name)
      .find((name) => name !== undefined && MYRIAD_CLONES.includes(name));
    const myriad = [
      ...(clone ? [{ from: clone, times: 1 }] : []),
      ...Object.entries(MYRIAD)
        .filter(([name]) => uses(variant, name))
        .map(([name, giver]) => ({ from: name, times: giver ? 1 + doublersOf(variant, giver, 'other').length : 1 })),
    ];
    if (myriad.length === 0) {
      return undefined;
    }
    const colors = new Set(
      Object.keys(COLORS)
        .filter((name) => uses(variant, name))
        .flatMap((name) => [...COLORS[name]]),
    ).size;
    const stated = statedColors(variant);
    const companion = Object.keys(COMPANIONS).find((name) => uses(variant, name));
    return {
      ...(clone && { attacker: clone }),
      myriad,
      attacking: doublersOf(variant, PRISMABASHER_CREATURE, 'attacking'),
      entering: doublersOf(variant, PRISMABASHER_CREATURE, 'entering'),
      colors,
      ...(stated !== undefined && stated > colors && { statedColors: Math.min(stated, MOST_COLORS) }),
      ...(companion && { companion }),
    };
  },
  calculator({ attacker: clone, myriad, attacking, entering, colors, statedColors: stated, companion }) {
    const attacker = shortName(clone ?? PRISMABASHER);
    const instances = myriad.reduce((sum, { times }) => sum + times, 0);
    const waves = instances * (1 + attacking.length);
    const vivid = 1 + entering.length;
    const given = myriad
      .filter(({ from }) => from !== clone)
      .map(({ from, times }) => `${times > 1 ? `${timesWord(times)} ` : ''}from ${shortName(from)}`);
    const gets = clone
      ? `${attacker} copies Prismabasher with myriad${given.length > 0 ? `, and gets it again ${listOf(given)}` : ''}`
      : `Prismabasher gets myriad ${listOf(given)}`;
    const doubled = (doublers: string[]) => `${timesWord(1 + doublers.length)} with ${listOf(doublers.map(shortName))}`;
    const triggers =
      attacking.length > 0 ? `, and ${instances > 1 ? 'each' : 'it'} triggers ${doubled(attacking)}` : '';
    const vividText = vivid > 1 ? `, ${doubled(entering)},` : '';
    const pump =
      colors === MOST_COLORS
        ? 'five creatures +5/+5, one for each color among your permanents'
        : 'up to X creatures +X/+X, X being the colors among your permanents';
    const inputs: Input[] = [
      ...(companion
        ? [
            choiceInput('companion', shortName(companion), [
              ['attacks', 'Attacks'],
              ...(COMPANIONS[companion].legendary
                ? [['commander', 'Attacks, as your commander'] as [string, string]]
                : []),
              ['back', "Can't attack"],
            ]),
          ]
        : []),
      ...(colors < MOST_COLORS
        ? [
            numberInput('colors', 'Colors among permanents you control', stated ?? colors, {
              min: colors,
              max: MOST_COLORS,
              hint: `X for Vivid: the combo's own permanents bring ${formatNumber(colors)}.`,
            }),
          ]
        : []),
    ];
    return {
      category: 'lethal',
      title: 'Who dies to the Prismabashers?',
      summary: `${gets}${triggers}: ${plural(waves, 'copy', 'copies')} attack each other opponent. Each copy's Vivid trigger${vividText} gives ${pump}. A trigger can only pick attackers already there, so the first copies have the fewest to choose from, and everything has trample.`,
      inputs,
      opponents: { fields: [OPPONENT_LIFE, BLOCKERS] },
      compute(values) {
        const choice = values.choices.companion;
        const swarm: Swarm = {
          waves,
          vivid,
          colors: values.numbers.colors ?? colors,
          ...(companion &&
            choice !== 'back' && {
              companion: { power: COMPANIONS[companion].power, commander: choice === 'commander' },
            }),
        };
        const opponents = values.opponents.map(({ life, blockers }) => ({ life, blockers }));
        const others = opponents.length - 1;
        const { home, outcomes } = bestAttack(opponents, swarm);
        const { attackers, power: homePower } = homeAttack(swarm);
        const power =
          homePower +
          waves * PRISMABASHER_POWER * others +
          swarm.colors * reach(swarm, opponents.length, attackers, others);
        return {
          headline: killedHeadline(outcomes),
          verdict: tableVerdict(outcomes),
          stats: [
            ...(others > 0
              ? [
                  {
                    label: `Attack with ${attacker}`,
                    value: `Opponent ${home + 1}`,
                    ...(companion && swarm.companion && { caption: `and ${shortName(companion)}` }),
                  },
                ]
              : []),
            {
              label: `${attacker} copies`,
              value: formatNumber(waves * others),
              caption: `${formatNumber(waves)} at each other opponent`,
            },
            {
              label: 'Vivid triggers',
              value: formatNumber(waves * vivid * others),
              caption: `${plural(swarm.colors, 'creature')} +${swarm.colors}/+${swarm.colors} each`,
            },
            { label: 'Attacking power', value: formatNumber(power), caption: 'at most, before blocks' },
          ],
          outcomes,
        };
      },
    };
  },
});
