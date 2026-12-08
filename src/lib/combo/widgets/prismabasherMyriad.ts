import type { Outcome } from './shared/calculator';
import { formatNumber, plural } from './shared/format';
import { OPPONENT_LIFE, choiceInput, numberInput } from './shared/inputs';
import { deaths, killedHeadline, lifeOutcome, tableVerdict } from './shared/outcomes';
import { defineWidget } from './shared/widget';
import { has } from './parse/variant';

/* Twinflame Travelers doubles Mass of Mysteries' trigger, giving Prismabasher myriad twice, and doubles
   each myriad trigger too: four waves of copies, each wave one more copy at every other opponent. */
const WAVES = 4;
/* Each copy's Vivid trigger, doubled, gives up to five creatures +5/+5: Mass of Mysteries alone brings
   all five colors. */
const TRIGGERS_PER_COPY = 2;
const TARGETS = 5;
const BOOST = 5;
const PRISMABASHER_POWER = 6;
const MASS_POWER = 5;
const COMMANDER_DAMAGE = 21;

export type MassOfMysteries = 'attacks' | 'commander' | 'back';

export interface Opponent {
  life: number;
  /* the toughness of the creatures they block with, added up: trample only has to get past that much */
  blockers: number;
}

/* The attackers at the opponent Prismabasher itself attacks: Mass of Mysteries too, if it can */
function homeAttack(mass: MassOfMysteries): { attackers: number; power: number } {
  return mass === 'back'
    ? { attackers: 1, power: PRISMABASHER_POWER }
    : { attackers: 2, power: PRISMABASHER_POWER + MASS_POWER };
}

/* The +5/+5s some opponents' attackers need: those at the opponent Prismabasher itself attacks, of which
   `attackers` take one from each trigger, and those at each other opponent, where the copies go. */
interface Claims {
  home?: { boosts: number; attackers: number };
  others: number[];
}

/* The most +5/+5s that `home` attackers at the opponent Prismabasher attacks, there from the start, and
   the copies at `others` other opponents can take between them. Each wave of copies brings two
   triggers per copy, and each trigger gives one +5/+5 to five different creatures already there: the
   first wave finds the fewest. */
export function reach(opponents: number, home: number, others: number): number {
  const triggers = TRIGGERS_PER_COPY * (opponents - 1);
  let boosts = 0;
  for (let wave = 1; wave <= WAVES; wave++) {
    boosts += triggers * Math.min(TARGETS, home + wave * others);
  }
  return boosts;
}

/* What is left of the +5/+5s once the claims are met, where it's tightest, and negative when they can't
   all be. By max-flow min-cut the claims are met when no group of them asks for more than its attackers
   can take, and of groups that look alike, the one asking the most is the tightest. With a newcomer
   counted in each group, the most +5/+5s the newcomer can get on top of the claims. */
function slack(opponents: number, claims: Claims, newcomer?: 'home' | 'other', homeAttackers = 0): number {
  const others = [...claims.others].sort((a, b) => b - a);
  let tightest = Infinity;
  for (const home of claims.home ? [undefined, claims.home] : [undefined]) {
    let asked = home?.boosts ?? 0;
    for (let count = 0; count <= others.length; count++) {
      asked += count > 0 ? others[count - 1] : 0;
      const attackers = (home?.attackers ?? 0) + (newcomer === 'home' ? homeAttackers : 0);
      tightest = Math.min(tightest, reach(opponents, attackers, count + (newcomer === 'other' ? 1 : 0)) - asked);
    }
  }
  return tightest;
}

/* The +5/+5s for attackers with `power` between them to deal `damage` past the blockers */
const boostsFor = (damage: number, power: number, blockers: number) =>
  Math.max(0, Math.ceil((damage + blockers - power) / BOOST));

/* How the opponent Prismabasher attacks dies, if it does: to the damage of `attackers` of its creatures,
   or to Mass of Mysteries' alone, as a commander dealing 21 */
interface HomeKill {
  boosts: number;
  attackers: number;
  commander: boolean;
}

export interface Attack {
  /* the opponent Prismabasher attacks, by its place in the list: the copies go to the others */
  home: number;
  /* the +5/+5s for the attackers at each opponent: Mass of Mysteries' alone at one dying to commander damage */
  boosts: number[];
  outcomes: Outcome[];
}

/* Where the +5/+5s go with Prismabasher attacking `home`: first to kill the opponents that need the
   fewest, as many as they can, then the rest of them to the survivors, the nearest to dying first. */
function attackAt(
  opponents: Opponent[],
  mass: MassOfMysteries,
  home: number,
  kill?: HomeKill,
): (Attack & { left: number }) | undefined {
  const count = opponents.length;
  const { attackers: homeAttackers, power: homePower } = homeAttack(mass);
  const claims: Claims = { ...(kill && { home: kill }), others: [] };
  if (slack(count, claims) < 0) {
    return undefined;
  }
  const power = (index: number) => (index !== home ? WAVES * PRISMABASHER_POWER : homePower);
  const need = (index: number) => boostsFor(opponents[index].life, power(index), opponents[index].blockers);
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
    if (slack(count, { ...claims, others: more }) < 0) {
      break;
    }
    claims.others = more;
    boosts[index] = need(index);
    killed++;
  }
  for (const index of byNeed([...(kill ? [] : [home]), ...others.slice(killed)])) {
    boosts[index] = slack(count, claims, index === home ? 'home' : 'other', homeAttackers);
    if (index === home) {
      claims.home = { boosts: boosts[index], attackers: homeAttackers };
    } else {
      claims.others.push(boosts[index]);
    }
    const { life, blockers } = opponents[index];
    const remaining = life - Math.max(0, power(index) + BOOST * boosts[index] - blockers);
    outcomes[index] = lifeOutcome(remaining);
    left += remaining;
  }
  return { home, boosts, outcomes, left };
}

/* Who dies, with the opponent Prismabasher attacks and the +5/+5s placed to kill the most. Of the
   attacks that kill as many, the one leaving the survivors the least life wins, then the one spending
   the fewest +5/+5s, then the one at the opponent first in the list. */
export function bestAttack(opponents: Opponent[], mass: MassOfMysteries): Attack {
  const { attackers: homeAttackers, power: homePower } = homeAttack(mass);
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
      { boosts: boostsFor(life, homePower, blockers), attackers: homeAttackers, commander: false },
      ...(mass === 'commander'
        ? [{ boosts: boostsFor(COMMANDER_DAMAGE, MASS_POWER, blockers), attackers: 1, commander: true }]
        : []),
    ];
    for (const kill of kills) {
      const attack = attackAt(opponents, mass, home, kill);
      if (attack && (!best || beats(score(attack), best.score))) {
        best = { attack: { home, boosts: attack.boosts, outcomes: attack.outcomes }, score: score(attack) };
      }
    }
  });
  return best!.attack;
}

const MASS = choiceInput('mass', 'Mass of Mysteries', [
  ['attacks', 'Attacks'],
  ['commander', 'Attacks, as your commander'],
  ['back', "Can't attack"],
]);
const BLOCKERS = numberInput('blockers', "Blockers' toughness", 0, {
  hint: 'Added up: trample carries the rest over.',
});

export const prismabasherMyriad = defineWidget('prismabasher-myriad', {
  detect: (variant) => has(variant, 'Mass of Mysteries', 'Prismabasher', 'Twinflame Travelers') && {},
  calculator: () => ({
    category: 'lethal',
    title: 'Who dies to the Prismabashers?',
    summary:
      "Mass of Mysteries gives Prismabasher myriad twice and Twinflame Travelers doubles every trigger: four copies attack each other opponent, and each copy's Vivid trigger, doubled too, gives five creatures +5/+5 each. A trigger can only pick attackers already there, so the first copies have the fewest to choose from, and everything has trample.",
    inputs: [MASS],
    opponents: { fields: [OPPONENT_LIFE, BLOCKERS] },
    compute(values) {
      const mass = values.choices.mass as MassOfMysteries;
      const opponents = values.opponents.map(({ life, blockers }) => ({ life, blockers }));
      const others = opponents.length - 1;
      const { home, outcomes } = bestAttack(opponents, mass);
      const { attackers, power: homePower } = homeAttack(mass);
      const power =
        homePower + WAVES * PRISMABASHER_POWER * others + BOOST * reach(opponents.length, attackers, others);
      return {
        headline: killedHeadline(outcomes),
        verdict: tableVerdict(outcomes),
        stats: [
          ...(others > 0
            ? [
                {
                  label: 'Attack with Prismabasher',
                  value: `Opponent ${home + 1}`,
                  ...(mass !== 'back' && { caption: 'and Mass of Mysteries' }),
                },
              ]
            : []),
          {
            label: 'Prismabasher copies',
            value: formatNumber(WAVES * others),
            caption: `${WAVES} at each other opponent`,
          },
          {
            label: 'Vivid triggers',
            value: formatNumber(WAVES * TRIGGERS_PER_COPY * others),
            caption: `${plural(TARGETS, 'creature')} +${BOOST}/+${BOOST} each`,
          },
          { label: 'Attacking power', value: formatNumber(power), caption: 'at most, before blocks' },
        ],
        outcomes,
      };
    },
  }),
});
