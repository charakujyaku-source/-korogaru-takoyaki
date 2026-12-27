import test from "node:test";
import assert from "node:assert/strict";
import { Run, rules } from "../src/game.ts";
test("steering and distance", () => {
  const g = new Run();
  for (let i = 0; i < 60; i++) g.tick(1);
  assert.equal(g.x, 0.85);
  assert.ok(g.distance > rules.speed);
});
test("collision, immunity and recovery", () => {
  const g = new Run();
  for (const type of ["cone", "cone", "heart"] as const) {
    g.drops = [{ x: 0, z: g.distance, type }];
    g.tick(0);
    assert.equal(g.hp, type === "heart" ? 3 : 2);
  }
});
test("stars charge boost and boost expires", () => {
  const g = new Run();
  g.activate();
  assert.equal(g.boost, 0);
  for (let i = 0; i < rules.charge; i++) {
    g.drops = [{ x: 0, z: 0, type: "star" }];
    g.tick(0);
  }
  g.activate();
  assert.equal(g.power, 0);
  assert.equal(g.boost, rules.duration);
  g.drops = [{ x: 0, z: 0, type: "cone" }];
  g.tick(0);
  assert.equal(g.hp, 3);
  for (let i = 0; i < rules.duration / rules.step; i++) g.tick(0);
  assert.equal(g.boost, 0);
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
