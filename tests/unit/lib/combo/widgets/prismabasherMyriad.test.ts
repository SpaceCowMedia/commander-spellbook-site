import { expect, test } from 'vitest';
import { deaths } from 'lib/combo/widgets/shared/outcomes';
import { MassOfMysteries, Opponent, bestAttack, prismabasherMyriad, reach } from 'lib/combo/widgets/prismabasherMyriad';
import { calculatorFor, expectSaneAtExtremes, run } from './testing/widgetTesting';

const prismabashers = () => calculatorFor(prismabasherMyriad, '7253-7254-7255');

const at40 = (count: number) => Array.from({ length: count }, () => ({ life: 40, blockers: 0 }));

test('asks whether Mass of Mysteries attacks, and each opponent their life and blockers', () => {
  const calculator = prismabashers();
  expect(calculator.inputs).toEqual([
    {
      kind: 'choice',
      key: 'mass',
      label: 'Mass of Mysteries',
      options: [
        { value: 'attacks', label: 'Attacks' },
        { value: 'commander', label: 'Attacks, as your commander' },
        { value: 'back', label: "Can't attack" },
      ],
      initial: 'attacks',
    },
  ]);
  expect(calculator.opponents?.fields.map(({ key, label, initial }) => [key, label, initial])).toEqual([
    ['life', 'Life', 40],
    ['blockers', "Blockers' toughness", 0],
  ]);
});

test('kills a table at 40 life many times over', () => {
  expect(run(prismabashers())).toEqual({
    headline: { label: 'Opponents killed', value: '3 of 3' },
    verdict: { tone: 'good', title: 'Every opponent dies' },
    stats: [
      { label: 'Attack with Prismabasher', value: 'Opponent 1', caption: 'and Mass of Mysteries' },
      { label: 'Prismabasher copies', value: '8', caption: '4 at each other opponent' },
      { label: 'Vivid triggers', value: '16', caption: '5 creatures +5/+5 each' },
      { label: 'Attacking power', value: '439', caption: 'at most, before blocks' },
    ],
    outcomes: [
      { tone: 'good', text: 'Dies' },
      { tone: 'good', text: 'Dies' },
      { tone: 'good', text: 'Dies' },
    ],
  });
  expectSaneAtExtremes(prismabashers());
});

test("the first wave's triggers find fewer than five attackers to boost", () => {
  /* the copies' four waves bring one copy each to the other opponent: the 2 triggers of each wave find
     Prismabasher, Mass of Mysteries and 1, 2, 3 then 4 copies */
  expect(reach(2, 2, 1)).toBe(2 * (3 + 4 + 5 + 5));
  /* three opponents: 4 then 5 attackers to pick from, 4 triggers a wave */
  expect(reach(3, 2, 2)).toBe(4 * (4 + 5 + 5 + 5));
  expect(reach(3, 1, 2)).toBe(4 * (3 + 5 + 5 + 5));
  /* from four opponents on, every trigger finds five, if Mass of Mysteries attacks too */
  expect(reach(4, 2, 3)).toBe(6 * 4 * 5);
  expect(reach(4, 1, 3)).toBe(6 * (4 + 5 + 5 + 5));
  expect(reach(1, 2, 0)).toBe(0);
  const power = (numbers: { mass: string; opponents: number }) =>
    run(prismabashers(), { choices: { mass: numbers.mass }, opponents: at40(numbers.opponents) }).stats?.at(-1)?.value;
  expect(power({ mass: 'attacks', opponents: 2 })).toBe('205');
  expect(power({ mass: 'back', opponents: 3 })).toBe('414');
  /* 11 from Prismabasher and Mass of Mysteries, 24 from the copies at each other opponent, and 200 from
     their 8 triggers of five +5/+5s */
  expect(power({ mass: 'attacks', opponents: 7 })).toBe('1,355');
});

test('splits the boosts between two opponents only so far', () => {
  /* the opponent Prismabasher and Mass of Mysteries attack takes at most 16 boosts, 91 damage, the
     copies at the other 20, 124 damage, and the two together 34 */
  const outcomes = (lives: number[]) =>
    run(prismabashers(), { opponents: lives.map((life) => ({ life, blockers: 0 })) }).outcomes;
  expect(outcomes([91, 114])).toEqual([
    { tone: 'good', text: 'Dies' },
    { tone: 'good', text: 'Dies' },
  ]);
  expect(outcomes([91, 115])).toEqual([
    { tone: 'good', text: 'Dies' },
    { tone: 'bad', text: 'Survives at 1' },
  ]);
  expect(outcomes([115, 91])).toEqual([
    { tone: 'bad', text: 'Survives at 1' },
    { tone: 'good', text: 'Dies' },
  ]);
  const result = run(prismabashers(), { opponents: [91, 115] });
  expect(result.verdict).toEqual({ tone: 'warn', title: '1 of 2 opponents dies' });
  expect(result.stats?.[0]).toEqual({
    label: 'Attack with Prismabasher',
    value: 'Opponent 1',
    caption: 'and Mass of Mysteries',
  });
});

test('sends Mass of Mysteries at the opponent with the most life, for 21 commander damage', () => {
  const opponents = [
    { life: 40, blockers: 0 },
    { life: 300, blockers: 0 },
    { life: 40, blockers: 0 },
  ];
  const asCommander = run(prismabashers(), { choices: { mass: 'commander' }, opponents });
  expect(asCommander.outcomes).toEqual([
    { tone: 'good', text: 'Dies' },
    { tone: 'good', text: 'Dies to commander' },
    { tone: 'good', text: 'Dies' },
  ]);
  expect(asCommander.stats?.[0].value).toBe('Opponent 2');
  expect(bestAttack(opponents, 'commander').boosts[1]).toBe(4);
  const otherwise = run(prismabashers(), { opponents });
  expect(otherwise.verdict).toEqual({ tone: 'warn', title: '2 of 3 opponents die' });
  expect(otherwise.outcomes?.[1].tone).toBe('bad');
  /* blockers make Mass of Mysteries need 21 past their toughness */
  const blocked = bestAttack([{ life: 300, blockers: 10 }, ...at40(2)], 'commander');
  expect(blocked.outcomes[0].text).toBe('Dies to commander');
  expect(blocked.boosts[0]).toBe(6);
});

test('trample carries all but the blockers toughness over', () => {
  /* alone with one opponent there are no copies: Prismabasher and Mass of Mysteries deal 11 */
  const alone = (opponent: Record<'life' | 'blockers', number>, mass = 'attacks') =>
    run(prismabashers(), { choices: { mass }, opponents: [opponent] });
  expect(alone({ life: 11, blockers: 0 }).outcomes).toEqual([{ tone: 'good', text: 'Dies' }]);
  expect(alone({ life: 6, blockers: 5 }).outcomes).toEqual([{ tone: 'good', text: 'Dies' }]);
  expect(alone({ life: 7, blockers: 5 }).outcomes).toEqual([{ tone: 'bad', text: 'Survives at 1' }]);
  expect(alone({ life: 7, blockers: 5 }, 'back').outcomes).toEqual([{ tone: 'bad', text: 'Survives at 6' }]);
  expect(alone({ life: 40, blockers: 0 }).stats).toEqual([
    { label: 'Prismabasher copies', value: '0', caption: '4 at each other opponent' },
    { label: 'Vivid triggers', value: '0', caption: '5 creatures +5/+5 each' },
    { label: 'Attacking power', value: '11', caption: 'at most, before blocks' },
  ]);
  const walled = bestAttack(
    [
      { life: 40, blockers: 0 },
      { life: 40, blockers: 30 },
    ],
    'attacks',
  );
  expect(walled.outcomes.map(({ tone }) => tone)).toEqual(['good', 'good']);
  /* 24 from the copies, then 46 more past the 30 toughness */
  expect(walled.boosts[walled.home === 0 ? 1 : 0]).toBe(10);
});

/* A max flow, trigger by trigger: each wave makes a copy at every other opponent, each copy triggers
   twice, and each trigger gives one +5/+5 to five different creatures already there. Whether the
   attackers at each opponent can get the boosts asked for them, Mass of Mysteries alone taking them at
   the opponent Prismabasher attacks when it's to deal commander damage there. */
function fits(count: number, home: number, mass: MassOfMysteries, asked: number[], commander: boolean): boolean {
  const creatures: { wave: number; opponent: number; mass?: boolean }[] = [{ wave: 1, opponent: home }];
  if (mass !== 'back') {
    creatures.push({ wave: 1, opponent: home, mass: true });
  }
  for (let wave = 1; wave <= 4; wave++) {
    for (let opponent = 0; opponent < count; opponent++) {
      if (opponent !== home) {
        creatures.push({ wave, opponent });
      }
    }
  }
  const triggers = Array.from({ length: 4 * 2 * (count - 1) }, (_, i) => Math.floor(i / (2 * (count - 1))) + 1);
  const source = 0;
  const firstTrigger = 1;
  const firstCreature = firstTrigger + triggers.length;
  const firstOpponent = firstCreature + creatures.length;
  const sink = firstOpponent + count;
  const capacity = Array.from({ length: sink + 1 }, () => new Array<number>(sink + 1).fill(0));
  triggers.forEach((wave, t) => {
    capacity[source][firstTrigger + t] = 5;
    creatures.forEach((creature, c) => {
      capacity[firstTrigger + t][firstCreature + c] = creature.wave <= wave ? 1 : 0;
    });
  });
  creatures.forEach((creature, c) => {
    if (!commander || creature.opponent !== home || creature.mass) {
      capacity[firstCreature + c][firstOpponent + creature.opponent] = Infinity;
    }
  });
  asked.forEach((boosts, opponent) => {
    capacity[firstOpponent + opponent][sink] = boosts;
  });
  let flow = 0;
  for (;;) {
    const from = new Array<number>(sink + 1).fill(-1);
    from[source] = source;
    const queue = [source];
    while (queue.length > 0 && from[sink] < 0) {
      const node = queue.shift()!;
      capacity[node].forEach((left, next) => {
        if (left > 0 && from[next] < 0) {
          from[next] = node;
          queue.push(next);
        }
      });
    }
    if (from[sink] < 0) {
      break;
    }
    let push = Infinity;
    for (let node = sink; node !== source; node = from[node]) {
      push = Math.min(push, capacity[from[node]][node]);
    }
    for (let node = sink; node !== source; node = from[node]) {
      capacity[from[node]][node] -= push;
      capacity[node][from[node]] += push;
    }
    flow += push;
  }
  return flow === asked.reduce((sum, boosts) => sum + boosts, 0);
}

const need = (damage: number, power: number, blockers: number) =>
  Math.max(0, Math.ceil((damage + blockers - power) / 5));

/* the most opponents any attack kills, trying every opponent to attack and every set of them to kill */
function mostKills(opponents: Opponent[], mass: MassOfMysteries): number {
  const count = opponents.length;
  const sets = Array.from({ length: 2 ** count }, (_, set) => set).sort(
    (a, b) => b.toString(2).split('1').length - a.toString(2).split('1').length,
  );
  let most = 0;
  for (let home = 0; home < count; home++) {
    for (const commander of mass === 'commander' ? [false, true] : [false]) {
      for (const set of sets) {
        const size = set.toString(2).split('1').length - 1;
        if (size <= most) {
          break;
        }
        const asked = opponents.map(({ life, blockers }, i) => {
          if (!(set & (1 << i))) {
            return 0;
          }
          if (i !== home) {
            return need(life, 24, blockers);
          }
          return commander ? need(21, 5, blockers) : need(life, mass === 'back' ? 6 : 11, blockers);
        });
        if (fits(count, home, mass, asked, commander && (set & (1 << home)) !== 0)) {
          most = size;
        }
      }
    }
  }
  return most;
}

/* the same numbers every run */
function random(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

test('kills as many as any way of placing the boosts trigger by trigger, and places them so', () => {
  const next = random(7253);
  const modes: MassOfMysteries[] = ['attacks', 'commander', 'back'];
  for (let round = 0; round < 200; round++) {
    const count = round < 160 ? 2 + Math.floor(next() * 2) : round < 190 ? 4 : 1;
    const mass = modes[Math.floor(next() * modes.length)];
    /* past where the boosts run out, for some */
    const highest = 40 + (count - 1) * 130;
    const opponents = Array.from({ length: count }, () => ({
      life: 1 + Math.floor(next() * highest),
      blockers: [0, 0, 0, 4, 13][Math.floor(next() * 5)],
    }));
    const attack = bestAttack(opponents, mass);
    const name = `${JSON.stringify(opponents)} with Mass of Mysteries ${mass}`;
    expect(deaths(attack.outcomes), name).toBe(mostKills(opponents, mass));
    const commander = attack.outcomes[attack.home].text === 'Dies to commander';
    expect(fits(count, attack.home, mass, attack.boosts, commander), name).toBe(true);
    opponents.forEach(({ life, blockers }, i) => {
      const power = i !== attack.home ? 24 : mass === 'back' ? 6 : 11;
      const damage = Math.max(0, power + 5 * attack.boosts[i] - blockers);
      const outcome = attack.outcomes[i];
      if (i === attack.home && commander) {
        expect(5 + 5 * attack.boosts[i] - blockers, name).toBeGreaterThanOrEqual(21);
      } else {
        expect(outcome, name).toEqual(
          damage >= life ? { tone: 'good', text: 'Dies' } : { tone: 'bad', text: `Survives at ${life - damage}` },
        );
      }
    });
  }
});
