import { describe, expect, test } from 'vitest';
import { deaths } from 'lib/combo/widgets/shared/outcomes';
import { Opponent, Swarm, bestAttack, prismabasherMyriad, reach } from 'lib/combo/widgets/prismabasherMyriad';
import type { FakeVariant } from './testing/fakeVariant';
import { fakeVariant } from './testing/fakeVariant';
import { calculatorFor, expectSaneAtExtremes, run } from './testing/widgetTesting';

const prismabashers = () => calculatorFor(prismabasherMyriad, '7253-7254-7255');

const at40 = (count: number) => Array.from({ length: count }, () => ({ life: 40, blockers: 0 }));

/* Mass of Mysteries, Prismabasher and Twinflame Travelers */
const MASS_SWARM: Swarm = { waves: 4, vivid: 2, colors: 5, companion: { power: 5, commander: false } };

describe('Mass of Mysteries, Prismabasher and Twinflame Travelers', () => {
  test('asks whether Mass of Mysteries attacks, and each opponent their life and blockers', () => {
    const calculator = prismabashers();
    expect(calculator.inputs).toEqual([
      {
        kind: 'choice',
        key: 'companion',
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
    expect(calculator.summary).toBe(
      "Prismabasher gets myriad twice from Mass of Mysteries, and each triggers twice with Twinflame Travelers: 4 copies attack each other opponent. Each copy's Vivid trigger, twice with Twinflame Travelers, gives five creatures +5/+5, one for each color among your permanents. A trigger can only pick attackers already there, so the first copies have the fewest to choose from, and everything has trample.",
    );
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
    const alone: Swarm = { ...MASS_SWARM, companion: undefined };
    /* the copies' four waves bring one copy each to the other opponent: the 2 triggers of each wave find
       Prismabasher, Mass of Mysteries and 1, 2, 3 then 4 copies */
    expect(reach(MASS_SWARM, 2, 2, 1)).toBe(2 * (3 + 4 + 5 + 5));
    /* three opponents: 4 then 5 attackers to pick from, 4 triggers a wave */
    expect(reach(MASS_SWARM, 3, 2, 2)).toBe(4 * (4 + 5 + 5 + 5));
    expect(reach(alone, 3, 1, 2)).toBe(4 * (3 + 5 + 5 + 5));
    /* from four opponents on, every trigger finds five, if Mass of Mysteries attacks too */
    expect(reach(MASS_SWARM, 4, 2, 3)).toBe(6 * 4 * 5);
    expect(reach(alone, 4, 1, 3)).toBe(6 * (4 + 5 + 5 + 5));
    expect(reach(MASS_SWARM, 1, 2, 0)).toBe(0);
    const power = (companion: string, opponents: number) =>
      run(prismabashers(), { choices: { companion }, opponents: at40(opponents) }).stats?.at(-1)?.value;
    expect(power('attacks', 2)).toBe('205');
    expect(power('back', 3)).toBe('414');
    /* 11 from Prismabasher and Mass of Mysteries, 24 from the copies at each other opponent, and 200 from
       their 8 triggers of five +5/+5s */
    expect(power('attacks', 7)).toBe('1,355');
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
    const asCommander = run(prismabashers(), { choices: { companion: 'commander' }, opponents });
    expect(asCommander.outcomes).toEqual([
      { tone: 'good', text: 'Dies' },
      { tone: 'good', text: 'Dies to commander' },
      { tone: 'good', text: 'Dies' },
    ]);
    expect(asCommander.stats?.[0].value).toBe('Opponent 2');
    const commander: Swarm = { ...MASS_SWARM, companion: { power: 5, commander: true } };
    expect(bestAttack(opponents, commander).boosts[1]).toBe(4);
    const otherwise = run(prismabashers(), { opponents });
    expect(otherwise.verdict).toEqual({ tone: 'warn', title: '2 of 3 opponents die' });
    expect(otherwise.outcomes?.[1].tone).toBe('bad');
    /* blockers make Mass of Mysteries need 21 past their toughness */
    const blocked = bestAttack([{ life: 300, blockers: 10 }, ...at40(2)], commander);
    expect(blocked.outcomes[0].text).toBe('Dies to commander');
    expect(blocked.boosts[0]).toBe(6);
  });

  test('trample carries all but the blockers toughness over', () => {
    /* alone with one opponent there are no copies: Prismabasher and Mass of Mysteries deal 11 */
    const alone = (opponent: Record<'life' | 'blockers', number>, companion = 'attacks') =>
      run(prismabashers(), { choices: { companion }, opponents: [opponent] });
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
      MASS_SWARM,
    );
    expect(walled.outcomes.map(({ tone }) => tone)).toEqual(['good', 'good']);
    /* 24 from the copies, then 46 more past the 30 toughness */
    expect(walled.boosts[walled.home === 0 ? 1 : 0]).toBe(10);
  });
});

describe('similar combos', () => {
  const spec = (fake: FakeVariant) => prismabasherMyriad.detect(fakeVariant(fake));
  const calculator = (fake: FakeVariant) => prismabasherMyriad.calculator(spec(fake)!);
  const myriad = 'Declare Prismabasher as an attacker. Its myriad ability triggers.';

  test('counts every way to give Prismabasher myriad, and every trigger doubler', () => {
    expect(spec({ uses: ['Blade of Selves', 'Prismabasher', 'Twinflame Travelers'], description: myriad })).toEqual({
      myriad: [{ from: 'Blade of Selves', times: 1 }],
      attacking: ['Twinflame Travelers'],
      entering: ['Twinflame Travelers'],
      colors: 3,
    });
    /* Isshin doubles attack triggers only, so not Mass of Mysteries' at the beginning of combat */
    expect(
      spec({ uses: ['Mass of Mysteries', 'Prismabasher', 'Isshin, Two Heavens as One'], description: myriad }),
    ).toEqual({
      myriad: [{ from: 'Mass of Mysteries', times: 1 }],
      attacking: ['Isshin, Two Heavens as One'],
      entering: [],
      colors: 5,
      companion: 'Mass of Mysteries',
    });
    /* Annie Joins Up doubles the legendary Mass of Mysteries' trigger, Elesh Norn every copy's Vivid */
    expect(
      spec({
        uses: ['Mass of Mysteries', 'Prismabasher', 'Annie Joins Up', 'Elesh Norn, Mother of Machines'],
        description: myriad,
      }),
    ).toMatchObject({
      myriad: [{ from: 'Mass of Mysteries', times: 2 }],
      attacking: [],
      entering: ['Elesh Norn, Mother of Machines'],
    });
    /* Roaming Throne naming Elemental doubles them all, as Twinflame Travelers does */
    expect(spec({ uses: ['Mass of Mysteries', 'Prismabasher', 'Roaming Throne'], description: myriad })).toMatchObject({
      myriad: [{ from: 'Mass of Mysteries', times: 2 }],
      attacking: ['Roaming Throne'],
      entering: ['Roaming Throne'],
    });
    /* Ironwill Forger isn't an Elemental */
    expect(
      spec({ uses: ['Ironwill Forger', 'Prismabasher', 'Twinflame Travelers'], description: myriad }),
    ).toMatchObject({
      myriad: [{ from: 'Ironwill Forger', times: 1 }],
      colors: 4,
    });
    expect(
      spec({
        uses: ['Legion Loyalty', 'Prismabasher', 'Panharmonicon', 'Wulfgar of Icewind Dale'],
        description: myriad,
      }),
    ).toEqual({
      myriad: [{ from: 'Legion Loyalty', times: 1 }],
      attacking: ['Wulfgar of Icewind Dale'],
      entering: ['Panharmonicon'],
      colors: 3,
    });
  });

  test('knows an adventure doubler by its permanent face', () => {
    expect(
      spec({
        uses: ['Mass of Mysteries', 'Prismabasher', 'Virtue of Knowledge // Vantress Visions'],
        description: myriad,
      }),
    ).toMatchObject({ entering: ['Virtue of Knowledge'], colors: 5 });
  });

  test('reads a clone of Prismabasher with myriad of its own as the attacker', () => {
    const auton: FakeVariant = {
      uses: [
        'Prismabasher',
        { name: 'Auton Soldier', battlefieldCardState: 'as a copy of Prismabasher' },
        'Twinflame Travelers',
      ],
      description:
        'Declare Auton Soldier as an attacker. Its myriad ability triggers twice due to Twinflame Travelers.',
    };
    expect(spec(auton)).toEqual({
      attacker: 'Auton Soldier',
      myriad: [{ from: 'Auton Soldier', times: 1 }],
      attacking: ['Twinflame Travelers'],
      entering: ['Twinflame Travelers'],
      colors: 3,
    });
    expect(calculator(auton).summary).toMatch(
      /^Auton Soldier copies Prismabasher with myriad, and it triggers twice with Twinflame Travelers: 2 copies attack each other opponent\./,
    );
    expect(run(calculator(auton)).stats?.slice(0, 2)).toEqual([
      { label: 'Attack with Auton Soldier', value: 'Opponent 1' },
      { label: 'Auton Soldier copies', value: '4', caption: '2 at each other opponent' },
    ]);
  });

  test('asks for the colors among your permanents when the combo leaves some to you', () => {
    const blade: FakeVariant = {
      uses: ['Blade of Selves', 'Prismabasher', 'Twinflame Travelers'],
      description: myriad,
    };
    const withBlade = calculator(blade);
    expect(withBlade.inputs).toEqual([
      {
        kind: 'number',
        key: 'colors',
        label: 'Colors among permanents you control',
        min: 3,
        max: 5,
        initial: 3,
        hint: "X for Vivid: the combo's own permanents bring 3.",
      },
    ]);
    expect(withBlade.summary).toMatch(
      /^Prismabasher gets myriad from Blade of Selves, and it triggers twice with Twinflame Travelers: 2 copies attack each other opponent\. Each copy's Vivid trigger, twice with Twinflame Travelers, gives up to X creatures \+X\/\+X, X being the colors among your permanents\./,
    );
    /* three colors: 24 boosts of +3/+3 in all, the copies at each other opponent needing 10 of them, which
       leaves 4 for Prismabasher */
    expect(run(withBlade).outcomes).toEqual([
      { tone: 'bad', text: 'Survives at 22' },
      { tone: 'good', text: 'Dies' },
      { tone: 'good', text: 'Dies' },
    ]);
    expect(run(withBlade, { numbers: { colors: 5 } }).verdict).toEqual({ tone: 'good', title: 'Every opponent dies' });
    expectSaneAtExtremes(withBlade);
    const fiveColors = calculator({ ...blade, easyPrerequisites: 'You control permanents of five different colors.' });
    expect(fiveColors.inputs[0]).toMatchObject({ min: 3, initial: 5 });
  });

  test('leaves alone combos without myriad or without Prismabasher', () => {
    expect(spec({ uses: ['Prismabasher', 'Twinflame Travelers'], description: myriad })).toBeUndefined();
    expect(spec({ uses: ['Blade of Selves', 'Twinflame Travelers'], description: myriad })).toBeUndefined();
    expect(
      spec({
        uses: ['Blade of Selves', 'Prismabasher'],
        description: 'Prismabasher enters, giving five creatures +5/+5.',
      }),
    ).toBeUndefined();
  });
});

/* A max flow, trigger by trigger: each wave makes a copy at every other opponent, each copy's Vivid
   triggers, and each trigger gives one +X/+X to X different creatures already there. Whether the
   attackers at each opponent can get the boosts asked for them, the companion alone taking them at the
   opponent Prismabasher attacks when it's to deal commander damage there. */
function fits(count: number, home: number, swarm: Swarm, asked: number[], commander: boolean): boolean {
  const creatures: { wave: number; opponent: number; companion?: boolean }[] = [{ wave: 1, opponent: home }];
  if (swarm.companion) {
    creatures.push({ wave: 1, opponent: home, companion: true });
  }
  for (let wave = 1; wave <= swarm.waves; wave++) {
    for (let opponent = 0; opponent < count; opponent++) {
      if (opponent !== home) {
        creatures.push({ wave, opponent });
      }
    }
  }
  const perWave = swarm.vivid * (count - 1);
  const triggers = Array.from({ length: swarm.waves * perWave }, (_, i) => Math.floor(i / perWave) + 1);
  const source = 0;
  const firstTrigger = 1;
  const firstCreature = firstTrigger + triggers.length;
  const firstOpponent = firstCreature + creatures.length;
  const sink = firstOpponent + count;
  const edges: { to: number; left: number }[] = [];
  const out: number[][] = Array.from({ length: sink + 1 }, () => []);
  const connect = (from: number, to: number, left: number) => {
    out[from].push(edges.length);
    edges.push({ to, left });
    out[to].push(edges.length);
    edges.push({ to: from, left: 0 });
  };
  triggers.forEach((wave, t) => {
    connect(source, firstTrigger + t, swarm.colors);
    creatures.forEach((creature, c) => {
      if (creature.wave <= wave) {
        connect(firstTrigger + t, firstCreature + c, 1);
      }
    });
  });
  creatures.forEach((creature, c) => {
    if (!commander || creature.opponent !== home || creature.companion) {
      connect(firstCreature + c, firstOpponent + creature.opponent, Infinity);
    }
  });
  asked.forEach((boosts, opponent) => connect(firstOpponent + opponent, sink, boosts));
  let flow = 0;
  for (;;) {
    const via = new Array<number>(sink + 1).fill(-1);
    via[source] = -2;
    const queue = [source];
    for (let head = 0; head < queue.length && via[sink] === -1; head++) {
      for (const edge of out[queue[head]]) {
        if (edges[edge].left > 0 && via[edges[edge].to] === -1) {
          via[edges[edge].to] = edge;
          queue.push(edges[edge].to);
        }
      }
    }
    if (via[sink] === -1) {
      break;
    }
    let push = Infinity;
    for (let node = sink; node !== source; node = edges[via[node] ^ 1].to) {
      push = Math.min(push, edges[via[node]].left);
    }
    for (let node = sink; node !== source; node = edges[via[node] ^ 1].to) {
      edges[via[node]].left -= push;
      edges[via[node] ^ 1].left += push;
    }
    flow += push;
  }
  return flow === asked.reduce((sum, boosts) => sum + boosts, 0);
}

const need = (damage: number, power: number, blockers: number, colors: number) =>
  Math.max(0, Math.ceil((damage + blockers - power) / colors));

const homePower = (swarm: Swarm) => 6 + (swarm.companion?.power ?? 0);

/* the most opponents any attack kills, trying every opponent to attack and every set of them to kill */
function mostKills(opponents: Opponent[], swarm: Swarm): number {
  const count = opponents.length;
  const size = (set: number) => set.toString(2).split('1').length - 1;
  const sets = Array.from({ length: 2 ** count }, (_, set) => set).sort((a, b) => size(b) - size(a));
  let most = 0;
  for (let home = 0; home < count; home++) {
    for (const commander of swarm.companion?.commander ? [false, true] : [false]) {
      for (const set of sets) {
        if (size(set) <= most) {
          break;
        }
        const asked = opponents.map(({ life, blockers }, i) => {
          if (!(set & (1 << i))) {
            return 0;
          }
          if (i !== home) {
            return need(life, swarm.waves * 6, blockers, swarm.colors);
          }
          return commander
            ? need(21, swarm.companion!.power, blockers, swarm.colors)
            : need(life, homePower(swarm), blockers, swarm.colors);
        });
        if (fits(count, home, swarm, asked, commander && (set & (1 << home)) !== 0)) {
          most = size(set);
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
  const pick = <T>(items: T[]) => items[Math.floor(next() * items.length)];
  for (let round = 0; round < 240; round++) {
    const count = round < 200 ? pick([2, 3]) : round < 230 ? 4 : 1;
    const swarm: Swarm = {
      waves: pick(count === 4 ? [1, 2, 4] : [1, 2, 3, 4, 6]),
      vivid: pick(count === 4 ? [1, 2] : [1, 2, 3]),
      colors: pick([1, 2, 3, 4, 5]),
      ...pick([
        {},
        { companion: { power: 5, commander: false } },
        { companion: { power: pick([3, 5]), commander: true } },
      ]),
    };
    /* past where the boosts run out, for some */
    const { attackers, power } = { attackers: swarm.companion ? 2 : 1, power: homePower(swarm) };
    const total = power + 6 * swarm.waves * (count - 1) + swarm.colors * reach(swarm, count, attackers, count - 1);
    const opponents = Array.from({ length: count }, () => ({
      life: 1 + Math.floor((next() * 1.4 * total) / count),
      blockers: pick([0, 0, 0, 4, 13]),
    }));
    const attack = bestAttack(opponents, swarm);
    const name = `${JSON.stringify(opponents)} with ${JSON.stringify(swarm)}`;
    expect(deaths(attack.outcomes), name).toBe(mostKills(opponents, swarm));
    const commander = attack.outcomes[attack.home].text === 'Dies to commander';
    expect(fits(count, attack.home, swarm, attack.boosts, commander), name).toBe(true);
    opponents.forEach(({ life, blockers }, i) => {
      const damage = Math.max(
        0,
        (i !== attack.home ? 6 * swarm.waves : power) + swarm.colors * attack.boosts[i] - blockers,
      );
      if (i === attack.home && commander) {
        expect(swarm.companion!.power + swarm.colors * attack.boosts[i] - blockers, name).toBeGreaterThanOrEqual(21);
      } else {
        expect(attack.outcomes[i], name).toEqual(
          damage >= life ? { tone: 'good', text: 'Dies' } : { tone: 'bad', text: `Survives at ${life - damage}` },
        );
      }
    });
  }
});
