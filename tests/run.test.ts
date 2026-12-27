import test from "node:test";
import assert from "node:assert/strict";
import { Run, rules } from "../src/game.ts";
test("steering and distance", () => {
  const g = new Run();
  for (let i = 0; i < 60; i++) g.tick(1);
  assert.equal(g.x, 0.85);
  assert.equal(Math.floor(g.distance), rules.speed);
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
