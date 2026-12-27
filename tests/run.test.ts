import test from "node:test";
import assert from "node:assert/strict";
import { Run, rules, stages } from "../src/game.ts";
test("steering and distance", () => {
  const g = new Run();
  for (let i = 0; i < 60; i++) g.tick(1);
  assert.equal(g.x, 0.85);
  assert.ok(g.distance > rules.speed);
});
test("cone damage respects invulnerability", () => {
  const g = new Run();
  for (let i = 0; i < 2; i++) {
    g.drops = [{ x: 0, z: g.distance, type: "cone" }];
    g.tick(0);
    assert.equal(g.hp, 2);
  }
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
      assert.equal(g.taken, 0);
    }
    assert.equal(g.stats.size, level.unlock);
    assert.ok(!g.isHazard(level.target));
    for (let i = 0; i < level.count; i++) {
      g.x = 0;
      g.drops = [{ x: 0, z: g.distance, type: level.target }];
      g.tick(0);
      assert.equal(g.stats.size, level.unlock + (i + 1) * level.gain);
    }
    if (stage === 0) {
      assert.equal(g.ready, true);
      assert.equal(g.stats.size, 5);
      for (let j = 0; j < 90; j++) g.tick(-1);
    }
  }
  assert.equal(g.won, true);
  assert.equal(g.total, 59);
  assert.equal(g.stats.size, 11559);
  const end = g.distance;
  g.tick(1);
  assert.equal(g.distance, end);
});
test("generated courses can be completed by steering toward targets", () => {
  for (let attempt = 0; attempt < 20; attempt++) {
    const g = new Run();
    for (let i = 0; i < 9000 && !g.won; i++) {
      const target = g.ready
        ? 1
        : (g.drops.find((d) => !g.isHazard(d.type))?.x ?? 0);
      g.tick(Math.sign(target - g.x));
    }
    assert.equal(g.won, true);
  }
});
import { height, grade, period } from "../src/terrain.ts";
test("continuous hills across the city boundary", () => {
  for (let d = 0; d < period; d++) {
    assert.ok(Math.abs(height(d) - height(d + period)) < 1e-9);
    assert.ok(
      Math.abs(grade(d) - (height(d + 0.01) - height(d - 0.01)) / 0.02) < 1e-6,
    );
  }
  assert.ok(grade(0) < 0 && grade(48) > 0);
});
test("hills affect forward speed in both directions", () => {
  const speedAt = (d: number) => {
    const g = new Run();
    g.distance = d;
    g.next = d + 20;
    g.tick(0);
    return (g.distance - d) / rules.step;
  };
  assert.ok(speedAt(0) > rules.speed);
  assert.ok(speedAt(48) < rules.speed);
});

import { moistureBar } from "../src/stats.ts";
test("moisture is bounded and grows outward from zero", () => {
  const { stats } = new Run();
  assert.equal(stats.moisture, 0);
  for (const [input, expected, left, width] of [
    [-150, -100, 0, 50],
    [-50, -50, 25, 25],
    [0, 0, 50, 0],
    [50, 50, 50, 25],
    [150, 100, 50, 50],
  ]) {
    stats.moisture = input;
    assert.equal(stats.moisture, expected);
    assert.deepEqual(moistureBar(stats.moisture), { left, width });
  }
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
    assert.equal(g.hp, 2);
    assert.equal(g.stats.size, g.level.start);
    for (let i = 0; i < g.level.prep; i++) {
      const next = g.drops[0];
      g.distance = next.z;
      g.x = next.x;
      g.tick(0);
    }
    assert.equal(g.preparing, false);
    assert.ok(
      g.drops.length > 0 && g.drops.every((d) => d.type === danger.type),
    );
    const next = g.drops[0];
    g.distance = next.z;
    g.x = next.x;
    g.tick(0);
    assert.equal(g.taken, 1);
    assert.equal(g.hp, 2);
  }
});
