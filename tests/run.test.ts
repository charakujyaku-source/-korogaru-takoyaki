import test from "node:test";
import assert from "node:assert/strict";
import {
  Run,
  rules,
  stages,
  highwayScale,
  modelScale,
  catX,
  highwayEncounter,
  marketEncounter,
  suburbEncounter,
  breakables,
  rivalMotion,
  type Kind,
} from "../src/game.ts";
test("steering and distance", () => {
  const g = new Run();
  for (let i = 0; i < 60; i++) g.tick(1);
  assert.equal(g.x, 0.85);
  assert.ok(g.distance > rules.speed);
});
function hit(g: Run, type: Kind, size?: number) {
  g.drops = [{ x: g.x, z: g.distance, type, size }];
  g.tick(0);
}
test("rocks remove ten percent, damage persists and collapse stops motion", () => {
  const g = new Run();
  hit(g, "rock");
  assert.equal(g.stats.size, 0.9);
  hit(g, "flour");
  assert.equal(g.stats.size, 1);
  hit(g, "cone");
  assert.ok(Math.abs(g.stats.size - 0.8) < 1e-8);
  for (let i = 0; i < 10; i++) hit(g, "rock");
  assert.ok(g.collapsed);
  const distance = g.distance;
  hit(g, "flour");
  assert.equal(g.distance, distance);
  const boundary = new Run();
  boundary.stats.size = 0.625;
  hit(boundary, "cone");
  assert.equal(boundary.stats.size, rules.collapse);
  assert.ok(boundary.collapsed);
});
test("mass boundaries and partial rival gains", () => {
  for (const [rival, outcome, expected] of [
    [0.49, "crush", 1.245],
    [0.5, "eject", 1.1],
    [0.999, "eject", 1.1998],
    [1, "tie", 1],
    [1.001, "knockback", 0.8],
    [1.5, "knockback", 0.8],
    [1.501, "shattered", 0],
  ] as const) {
    const g = new Run();
    hit(g, "rival", rival);
    assert.equal(g.impact?.outcome, outcome);
    assert.equal(g.stats.size, expected);
    assert.equal(g.collapsed, expected === 0);
    assert.equal(g.total, rival < 1 ? 1 : 0);
  }
});
test("knockback moves the player, ends on the road and respects collapse", () => {
  const g = new Run();
  g.stats.size = 2;
  hit(g, "rival", 3);
  assert.equal(g.stats.size, 1.6);
  for (let i = 0; i < 10; i++) g.tick(0);
  assert.ok(g.x < 0 && g.airborne > 0);
  for (let i = 0; i < 20; i++) g.tick(0);
  assert.equal(g.airborne, 0);
  const small = new Run();
  small.stats.size = 0.625;
  hit(small, "rival", 0.8);
  assert.equal(small.stats.size, 0.5);
  assert.ok(small.collapsed);
});
test("composition tracks size-weighted absorption and retains proportions after losses", () => {
  const g = new Run(),
    f = g.stats.fractions;
  assert.equal(f.flour, 0.9);
  assert.equal(f.sauce, 0.1);
  hit(g, "flour");
  assert.ok(Math.abs(f.flour - 1 / 1.1) < 1e-8);
  const mix = { ...f };
  hit(g, "rock");
  assert.deepEqual(f, mix);
  hit(g, "rival", 0.8);
  assert.ok(Math.abs(f.sauce - (0.09 + 0.016) / 1.15) < 1e-8);
  g.stats.absorb("mountain", 100);
  assert.ok(Math.abs(Object.values(f).reduce((a, b) => a + b) - 1) < 1e-8);
});
test("guardrail requires size and steering, then houses, towers, mountains and planets lead to victory", () => {
  const g = new Run();
  g.x = 0.85;
  g.tick(1);
  assert.equal(g.stage, 0);
  assert.equal(g.breach, 0);
  for (let stage = 0; stage < stages.length; stage++) {
    assert.equal(g.stage, stage);
    const level = g.level;
    assert.equal(g.stats.size, level.start);
    for (let j = 0; j < level.prep; j++) {
      assert.ok(g.isHazard(level.target));
      g.x = 0;
      g.drops = [{ x: 0, z: g.distance, type: level.previous.target }];
      g.tick(0);
    }
    assert.equal(g.stats.size, level.unlock);
    assert.ok(!g.isHazard(level.target));
    for (let i = 0; i < level.count; i++) {
      g.x = 0;
      g.drops = [{ x: 0, z: g.distance, type: level.target }];
      g.tick(0);
      assert.equal(
        g.stats.size,
        Number((level.unlock + (i + 1) * level.gain).toFixed(10)),
      );
    }
    if (stage === 0) {
      assert.equal(g.ready, true);
      assert.equal(g.stats.size, 20);
      for (let j = 0; j < 90; j++) g.tick(-1);
    }
  }
  assert.equal(g.won, true);
  assert.equal(g.total, 629);
  assert.equal(g.stats.size, 62500);
  const end = g.distance;
  g.tick(1);
  assert.equal(g.distance, end);
});
test("generated courses can be completed by steering toward targets", () => {
  for (let attempt = 0; attempt < 20; attempt++) {
    const g = new Run();
    for (let i = 0; i < 75000 && !g.won; i++) {
      // Hold the line while staggered secondary objects pass.
      if (g.stage && g.drops.length && !g.drops[0].primary) {
        g.tick(0);
        continue;
      }
      const target = g.ready
        ? 1
        : (g.drops.find((d) => !g.isHazard(d.type, d.size))?.x ?? 0);
      g.tick(Math.sign(target - g.x));
    }
    assert.equal(g.won, true);
  }
});
import { offset, turn, asphaltOffset, tileLength } from "../src/terrain.ts";
test("curves share a continuous centerline and include both directions", () => {
  let left = false,
    right = false;
  for (let d = 0; d < 300; d++) {
    assert.equal(offset(d, 0), 0);
    assert.ok(
      Math.abs(turn(d, 18) - (offset(d, 18.001) - offset(d, 17.999)) / 0.002) <
        1e-6,
    );
    if (offset(d, 26) < -3) left = true;
    if (offset(d, 26) > 3) right = true;
  }
  assert.ok(left && right);
});
test("each run starts with fresh takoyaki stats", () => {
  const { stats } = new Run();
  assert.equal(stats.size, 1);
  assert.equal(stats.octopus, 0);
  assert.equal(stats.status, "純粋なたこ焼き");
});

test("each new stage offers safe previous items and an oversized hazard, then converts existing hazards", () => {
  for (let stage = 1; stage < stages.length; stage++) {
    const g = new Run();
    g.stage = stage;
    g.stats.size = g.level.start;
    g.tick(0);
    const [food, danger] = g.drops;
    assert.equal(food.type, stages[stage - 1].target);
    assert.equal(danger.type, g.level.target);
    assert.notEqual(food.x, danger.x);
    g.x = danger.x;
    g.distance = danger.z;
    g.tick(0);
    assert.equal(g.stats.size, g.level.start * 0.8);
    for (let i = 0; i < 100 && g.preparing; i++) {
      for (let n = 0; n < 500 && !g.drops[0]?.primary; n++) g.tick(0);
      assert.ok(g.drops[0]?.primary);
      const next = g.drops[0];
      g.distance = next.z;
      g.x = next.x;
      g.tick(0);
    }
    assert.equal(g.preparing, false);
    assert.ok(g.drops.some((d) => d.type === food.type));
    const next = g.drops.find((d) => d.type === danger.type)!;
    assert.ok(next && !g.isHazard(next.type));
    for (let n = 0; n < 500 && g.drops[0] !== next; n++) g.tick(0);
    assert.equal(g.drops[0], next);
    g.distance = next.z;
    g.x = next.x;
    g.tick(0);
    assert.ok(g.stats.size >= g.level.unlock + g.level.gain);
  }
});

test("asphalt stays aligned with world landmarks across tile boundaries", () => {
  const landmark = 39;
  for (const distance of [0, 1.75, 11.99, 12, 17.3, 29.5]) {
    const ahead = landmark - distance;
    const uv = ahead / tileLength + asphaltOffset(distance);
    assert.ok(Math.abs((uv % 1) - ((landmark / tileLength) % 1)) < 1e-10);
  }
});

test("all stages vary pickup gaps and lanes within reachable bounds", (t) => {
  for (let stage = 0; stage < stages.length; stage++) {
    const g = new Run();
    g.stage = stage;
    g.stats.size = g.level.start;
    const nextGap = (v: number) => {
      t.mock.method(Math, "random", () => v);
      const z = g.next;
      g.distance = z - rules.lookAhead + 2;
      g.tick(0);
      t.mock.restoreAll();
      return g.drops.find((d) => d.z === z)!;
    };
    g.next = 3000;
    const a = nextGap(0),
      b = nextGap(0.999),
      c = nextGap(0);
    assert.equal(a.x, 0);
    assert.ok(b.x > 0 && c.x < 0);
    assert.ok(b.z - a.z < g.level.gap && c.z - b.z > g.level.gap);
    assert.ok(
      ((b.z - a.z) * rules.steer) / rules.limit >=
        1.3 + 2 * rules.laneJitter - 1e-8,
    );
  }
});

test("octopus tokens charge one dash and do not change composition", () => {
  const g = new Run();
  const before = { ...g.stats.fractions };
  assert.equal(g.dash(), false);
  g.tokens = [{ x: 0.65, z: 0 }];
  g.tick(0);
  assert.equal(g.stats.octopus, 0);
  for (let i = 0; i < 4; i++) {
    g.tokens = [{ x: 0, z: g.distance }];
    g.tick(0);
  }
  assert.equal(g.stats.octopus, 3);
  assert.deepEqual(g.stats.fractions, before);
  assert.equal(g.dash(), true);
  assert.equal(g.stats.octopus, 0);
  assert.equal(g.dash(), false);
  const z = g.distance;
  hit(g, "rock");
  assert.ok(g.distance - z > rules.speed * rules.step * 1.5);
  hit(g, "rival", 4.5);
  assert.equal(g.stats.size, 1);
  hit(g, "rival", 0.8);
  assert.equal(g.stats.size, 1.16);
  g.drops = [];
  g.next = 1000;
  for (let i = 0; i < rules.boostSeconds / rules.step; i++) g.tick(0);
  assert.equal(g.boost, 0);
  hit(g, "rock");
  assert.ok(Math.abs(g.stats.size - 1.044) < 1e-9);
});
test("dash passes locked targets without unlocking them", () => {
  const g = new Run();
  g.stage = 1;
  g.stats.size = 20;
  g.stats.octopus = 3;
  assert.ok(g.dash());
  hit(g, "stall");
  assert.equal(g.stats.size, 20);
  assert.ok(g.preparing);
});

test("triple base speed with a lower average pickup rate across all stages", () => {
  const g = new Run();
  for (let i = 0; i < 60; i++) g.tick(0);
  assert.ok(g.distance >= 33 && g.distance < 34);
  assert.equal(g.stats.octopus, 0);
  assert.equal(g.stats.size, 1);
  const oldGaps = [14, 16, 17, 20, 21, 22];
  for (const [i, stage] of stages.entries()) {
    assert.ok(
      Math.abs(rules.speed / stage.gap - (0.8 * 11) / oldGaps[i]) < 1e-9,
    );
    assert.ok(
      Math.abs(rules.limit / stage.gap - (0.8 * 18) / oldGaps[i]) < 1e-9,
    );
  }
});

test("mass units preserve other gains while flour gives one tenth", () => {
  assert.deepEqual(
    stages.map((s) => s.mass),
    [1, 10, 30, 180, 1000, 10000],
  );
  assert.deepEqual(
    stages.map((s) => s.gain),
    [0.1, 1, 3, 18, 100, 1000],
  );
  assert.deepEqual(
    stages.map((s) => s.goal),
    [20, 100, 250, 1600, 10000, 62500],
  );
  const g = new Run();
  hit(g, "flour");
  assert.equal(g.stats.size, 1.1);
});
test("rivals roll forward with radius-dependent spin and meet at the collision point", () => {
  const a = rivalMotion(0, 100, 1),
    b = rivalMotion(40, 100, 1);
  const travel = 40 + b.ahead - a.ahead;
  assert.ok(travel > 0 && b.ahead < a.ahead);
  assert.equal(-b.rotation * 0.8 * highwayScale(1), travel);
  assert.equal(rivalMotion(40, 100, 4).rotation, b.rotation / 2);
  assert.equal(rivalMotion(100, 100, 1).ahead, 0);
});

test("cones and stones change from hazards to pure material pickups at their boundaries", () => {
  for (const [type, unlock, gain, ingredient] of [
    ["cone", 2, 0.2, "plastic"],
    ["rock", 5, 0.25, "stone"],
  ] as const) {
    const g = new Run();
    g.stats.size = unlock - 0.01;
    assert.ok(g.isHazard(type));
    hit(g, type);
    assert.equal(g.stats.fractions[ingredient], 0);
    g.stats.size = unlock;
    assert.ok(!g.isHazard(type));
    hit(g, type);
    assert.equal(g.stats.size, unlock + gain);
    assert.equal(g.stats.fractions[ingredient], gain / (unlock + gain));
    assert.notEqual(g.stats.status, "純粋なたこ焼き");
  }
});
test("rival absorption transfers only the absorbed mass of that recipe", () => {
  const g = new Run();
  g.drops = [{ x: 0, z: 0, type: "rival", size: 0.8, recipe: "stone" }];
  g.tick(0);
  assert.equal(g.stats.status, "岩石入りたこ焼き");
  assert.ok(Math.abs(g.stats.fractions.stone - (0.16 * 0.7) / 1.16) < 1e-10);
  assert.ok(
    Math.abs(Object.values(g.stats.fractions).reduce((a, b) => a + b, 0) - 1) <
      1e-10,
  );
});
test("start small and automatically enter market after reaching 20", () => {
  const g = new Run();
  assert.ok(g.scale < 0.6);
  g.stats.size = 19.8;
  hit(g, "cone");
  for (let i = 0; i < 90; i++) g.tick(0);
  assert.equal(g.level.name, "商店街");
  assert.equal(g.stats.size, 20);
});

test("cars are hazards on the highway; the 25x iron rule is independent of the 20x exit", () => {
  const g = new Run();
  assert.equal(g.level.goal, 20);
  assert.equal(breakables.car.mass, 18);
  hit(g, "car");
  assert.equal(g.stats.size, 0.8);
  // Isolate the collision rule without delaying the normal highway exit.
  g.stage = 1;
  g.stats.size = 24.99;
  assert.ok(g.isHazard("car"));
  g.stats.size = 25;
  assert.ok(!g.isHazard("car"));
  hit(g, "car");
  assert.equal(g.stats.size, 26.8);
  assert.equal(g.stats.fractions.iron, 1.8 / 26.8);
});
test("crossing cats fly away at six without changing player composition", () => {
  const g = new Run();
  const cat = { x: 0.65, z: 30, type: "cat" as const, direction: 1 };
  assert.equal(rules.cat.mass, 6);
  assert.ok(catX(cat, 30) < 0);
  assert.equal(catX(cat, 0), cat.x);
  g.stats.size = 5.9;
  hit(g, "cat");
  assert.ok(g.stats.size < 5.9);
  g.stats.size = 6;
  hit(g, "cat");
  assert.equal(g.stats.size, 6);
  assert.equal(g.impact?.type, "cat");
  assert.equal(g.impact?.outcome, "eject");
  assert.equal(g.stats.status, "純粋なたこ焼き");
});
test("giants follow normal collision ratios but cannot be crushed before the exit", () => {
  for (const size of rules.giantSizes) {
    const g = new Run();
    g.stats.size = 19.99;
    assert.ok(size <= 30 && g.isHazard("rival", size));
    hit(g, "rival", size);
    assert.equal(g.impact?.outcome, size === 30 ? "shattered" : "knockback");
  }
});
test("pure taiyaki stops rotation strictly above half and recovers when diluted", () => {
  const g = new Run();
  for (let i = 0; i < 5; i++) hit(g, "taiyaki", 0.4);
  assert.equal(g.stats.size, 2);
  assert.ok(Math.abs(g.stats.fractions.taiyaki - 0.5) < 1e-10);
  assert.equal(g.stats.stuck, false);
  hit(g, "taiyaki", 0.4);
  assert.equal(g.stats.stuck, true);
  const { spin, distance } = g;
  g.tick(0);
  assert.equal(g.spin, spin);
  assert.ok(
    Math.abs(
      g.distance -
        distance -
        (rules.speed + distance * rules.acceleration) * rules.step * 0.25,
    ) < 1e-9,
  );
  hit(g, "flour");
  hit(g, "flour");
  assert.equal(g.stats.stuck, false);
  g.tick(0);
  assert.ok(g.spin > spin);
});
test("all new encounters can spawn in the highway pool", (t) => {
  const kinds = new Set();
  for (const roll of [0.29, 0.38, 0.59, 0.7]) {
    t.mock.method(Math, "random", () => roll);
    const d = highwayEncounter();
    kinds.add(d.type);
    if (d.type === "rival") assert.ok(d.size! >= 24);
    t.mock.restoreAll();
  }
  assert.equal(kinds.size, 4);
});

function marketRun(size: number) {
  const g = new Run();
  g.stage = 1;
  g.stats.size = size;
  g.next = 10000;
  return g;
}
test("bomb thresholds, powder expenditure and temporary size", () => {
  const small = marketRun(31);
  hit(small, "bomb");
  assert.ok(small.blast);
  assert.equal(small.stats.size, 24.8);
  const g = marketRun(32);
  hit(g, "bomb");
  assert.equal(g.stats.size, 32.4);
  assert.equal(g.stats.powderMass, 4);
  hit(g, "cone");
  assert.equal(g.stats.powderMass, 4);
  g.stats.size *= 0.7;
  const before = g.stats.size;
  hit(g, "car");
  assert.ok(Math.abs(g.stats.size - (before - 0.1 + 1.8)) < 1e-8);
  assert.equal(g.stats.powderMass, 1.8);
  assert.ok(g.stats.fractions.iron > 0);
  assert.ok(g.isHazard("car"));
});
test("crow pecks, rebounds at 28 and is absorbed at 35", () => {
  const g = marketRun(25);
  hit(g, "crow");
  assert.equal(g.stats.size, 20);
  g.stats.size = 28;
  hit(g, "crow");
  assert.equal(g.impact?.type, "crow");
  assert.equal(g.stats.size, 28);
  g.stats.size = 35;
  hit(g, "crow");
  assert.equal(g.stats.size, 35.6);
  assert.ok(Math.abs(g.stats.fractions.crow - 0.6 / 35.6) < 1e-10);
});
test("aunt tracks weakly, takes food first and pierces at exactly half", () => {
  const g = marketRun(12);
  g.stats.absorb("stone", 18);
  g.drops = [{ x: -0.65, z: 35, type: "aunt" }];
  g.tick(0);
  assert.ok(g.drops[0].x > -0.65 && g.drops[0].x < -0.6);
  hit(g, "aunt");
  assert.equal(g.stats.size, 24);
  assert.equal(g.stats.foodShare, 0.25);
  assert.ok(Math.abs(g.stats.fractions.stone - 0.75) < 1e-8);
  const fatal = marketRun(15);
  fatal.stats.absorb("iron", 15);
  hit(fatal, "aunt");
  assert.ok(fatal.stabbed && fatal.collapsed);
  const low = marketRun(1);
  low.stats.absorb("stone", 29);
  hit(low, "aunt");
  assert.equal(low.stats.foodShare, 0);
  assert.ok(Math.abs(low.stats.fractions.stone - 1) < 1e-8);
});
test("previous targets spawn after unlock with their own mass", (t) => {
  t.mock.method(Math, "random", () => 0.1);
  for (let i = 1; i < stages.length; i++) {
    const g = new Run();
    g.stage = i;
    g.stats.size = g.level.unlock;
    g.tick(0);
    const old = g.drops.find((d) => d.type === g.level.previous.target)!;
    assert.ok(old);
    g.x = old.x;
    g.distance = old.z;
    g.tick(0);
    assert.equal(g.stats.size, g.level.unlock + g.level.previous.gain);
  }
});
test("market includes every requested encounter and both rival classes", (t) => {
  const kinds = [];
  for (let i = 0; i < 10; i++) {
    t.mock.method(Math, "random", () => (i + 0.5) / 10);
    const d = marketEncounter();
    kinds.push(d.type === "rival" && d.size! >= 120 ? "giant" : d.type);
    t.mock.restoreAll();
  }
  assert.deepEqual(kinds.sort(), [
    "aunt",
    "bomb",
    "car",
    "cone",
    "crow",
    "giant",
    "melon",
    "rival",
    "rock",
    "taiyaki",
  ]);
});

test("market encounters cover both inclusive size ranges independently of highway sizes", (t) => {
  for (const [index, type, min, max] of [
    [4, "rival", 18, 80],
    [5, "rival", 120, 250],
    [6, "taiyaki", 18, 80],
  ] as const) {
    for (const [roll, size] of [
      [0, min],
      [0.5, Math.floor((min + max + 1) / 2)],
      [1 - Number.EPSILON, max],
    ]) {
      let first = true;
      t.mock.method(Math, "random", () => {
        if (first) {
          first = false;
          return (index + 0.5) / 10;
        }
        return roll;
      });
      const d = marketEncounter();
      t.mock.restoreAll();
      assert.equal(d.type, type);
      assert.equal(d.size, size);
    }
  }
});
test("market model scale matches the player and the rolling radius", () => {
  const g = marketRun(80);
  assert.equal(g.scale, modelScale(80, 1));
  assert.ok(modelScale(18, 1) < g.scale && g.scale < modelScale(120, 1));
  assert.ok(modelScale(250, 1) < modelScale(250, 0));
  const motion = rivalMotion(40, 100, 250, 1);
  assert.ok(
    Math.abs(
      -motion.rotation * 0.8 * modelScale(250, 1) - 40 * rules.rivalSpeedRatio,
    ) < 1e-9,
  );
});
test("the market ends at 100 and carries excess size into the suburb", () => {
  const g = marketRun(98);
  hit(g, "stall");
  assert.equal(g.stage, 1);
  hit(g, "stall");
  assert.equal(g.stage, 2);
  assert.equal(g.stats.size, 100);
  const overshoot = marketRun(99);
  hit(overshoot, "rival", 80);
  assert.equal(overshoot.stage, 2);
  assert.equal(overshoot.stats.size, 115);
});

test("later stages stagger secondary items and leave room to steer", (t) => {
  t.mock.method(Math, "random", () => 0.4);
  for (let stage = 1; stage < stages.length; stage++) {
    const g = new Run();
    g.stage = stage;
    g.stats.size = g.level.start;
    g.next = 10;
    g.tick(0);
    const main = g.drops.filter((d) => d.primary)[1];
    const extra = g.drops.find((d) => d.z > main.z)!;
    assert.ok(
      extra.z - main.z >= 3 && extra.z - main.z <= rules.scatter.offset,
    );
    assert.ok(Math.abs(extra.x - main.x) > 0.6);
  }
});
test("unbroken melon converts a whole ingredient, excluding existing melon", (t) => {
  t.mock.method(Math, "random", () => 0.999);
  const g = marketRun(49);
  hit(g, "melon");
  assert.equal(g.stats.size, 39.2);
  assert.equal(g.stats.fractions.sauce, 0);
  assert.equal(g.stats.fractions.melon, 0.1);
  assert.equal(g.stats.isMelon, false);
  hit(g, "melon");
  assert.equal(g.stats.fractions.melon, 1);
  assert.equal(g.stats.status, "スイカ");
  assert.equal(g.vanished, false);
});
test("breaking a melon at 50 converts flour and adds 28 mass of pure melon", (t) => {
  t.mock.method(Math, "random", () => 0);
  const g = marketRun(50);
  hit(g, "melon");
  assert.equal(g.stats.size, 52.8);
  assert.equal(g.stats.fractions.flour, 0);
  assert.ok(Math.abs(g.stats.fractions.melon * 52.8 - 47.8) < 1e-8);
  assert.equal(g.stats.isMelon, true);
  assert.equal(g.stats.stuck, false);
});
test("half melon transforms, dilution reverts and melon collision ends even a dash", () => {
  const g = marketRun(25);
  g.stats.absorb("melon", 25);
  assert.equal(g.stats.isMelon, true);
  g.stats.absorb("flour", 1);
  assert.equal(g.stats.isMelon, false);
  g.stats.absorb("melon", 1);
  g.boost = 1;
  hit(g, "melon");
  assert.ok(g.vanished && g.collapsed);
  assert.equal(g.drops.length, 0);
});

test("suburb draws seven encounters with inclusive size limits", (t) => {
  for (const [i, type, min, max] of [
    [0, "rival", 90, 220],
    [1, "rival", 240, 300],
    [2, "taiyaki", 90, 220],
    [3, "melon", undefined, undefined],
    [4, "bomb", undefined, undefined],
    [5, "lion", undefined, undefined],
    [6, "dump", undefined, undefined],
  ] as const) {
    for (const [roll, expected] of [
      [0, min],
      [0.99999, max],
    ] as const) {
      let first = true;
      t.mock.method(Math, "random", () => {
        if (!first) return roll;
        first = false;
        return (i + 0.5) / 7;
      });
      const drop = suburbEncounter();
      t.mock.restoreAll();
      assert.equal(drop.type, type);
      assert.equal(drop.size, expected);
    }
  }
});
test("suburb rivals appear before and after unlocking houses, using the player scale", (t) => {
  t.mock.method(Math, "random", () => 0.1);
  for (const size of [100, 180]) {
    const g = new Run();
    g.stage = 2;
    g.stats.size = size;
    g.next = 10;
    g.tick(0);
    assert.ok(g.drops.some((d) => d.type === "rival" && d.size === 103));
    assert.equal(modelScale(size, 2), g.scale);
    assert.ok(modelScale(90, 2) < g.scale && g.scale < modelScale(240, 2));
    hit(g, "rival", size);
    assert.equal(g.objective, "引き分け");
  }
});
test("houses always add 30 mass of wood including in the city", () => {
  for (const stage of [2, 3]) {
    const g = new Run();
    g.stage = stage;
    const size = (g.stats.size = g.level.unlock);
    hit(g, "house");
    assert.equal(g.stats.size, size + 3);
    assert.equal(g.stats.fractions.wood, 3 / (size + 3));
  }
});
test("lions repel at 135 without absorption and trucks give 90 iron at 150", () => {
  for (const [kind, limit] of [
    ["lion", 135],
    ["dump", 150],
  ] as const) {
    const g = new Run();
    g.stage = 2;
    g.next = 10000;
    g.stats.size = limit - 1;
    assert.ok(g.isHazard(kind));
    hit(g, kind);
    assert.equal(g.stats.size, (limit - 1) * 0.8);
    g.stats.size = limit;
    assert.ok(!g.isHazard(kind));
    const before = { ...g.stats.fractions };
    hit(g, kind);
    if (kind === "lion") {
      assert.equal(g.impact?.outcome, "eject");
      assert.equal(g.stats.size, 135);
      assert.deepEqual(g.stats.fractions, before);
    } else {
      assert.equal(g.stats.size, 159);
      assert.equal(g.stats.fractions.iron, 9 / 159);
    }
  }
});
