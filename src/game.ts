import { TakoyakiStats } from "./stats.ts";
import { grade } from "./terrain.ts";
export const rules = {
  step: 1 / 60,
  hp: 3,
  speed: 11,
  limit: 24,
  acceleration: 0.011,
  hillFactor: 0.52,
  steer: 2.1,
  gap: 14,
  radius: 0.29,
  shield: 1.3,
  charge: 4,
  duration: 4,
  bonus: 100,
};
export type Drop = { x: number; z: number; type: "star" | "cone" | "heart" };
export class Run {
  stats = new TakoyakiStats();
  x = 0;
  distance = 0;
  hp = rules.hp;
  stars = 0;
  power = 0;
  boost = 0;
  shield = 0;
  next = 18;
  drops: Drop[] = [];
  get score() {
    return Math.floor(this.distance) + this.stars * rules.bonus;
  }
  activate() {
    if (this.power === rules.charge && !this.boost) {
      this.power = 0;
      this.boost = rules.duration;
    }
  }
  tick(dir: number) {
    const r = rules,
      dt = r.step;
    this.shield = Math.max(0, this.shield - dt);
    this.boost = Math.max(0, this.boost - dt);
    this.x = Math.min(0.85, Math.max(-0.85, this.x + dir * dt * r.steer));
    this.distance +=
      dt *
      Math.min(r.limit, r.speed + this.distance * r.acceleration) *
      (1 - r.hillFactor * grade(this.distance)) *
      (this.boost ? 2 : 1);
    while (this.next < this.distance + 90) {
      const lane = Math.floor(Math.random() * 3);
      const x = (lane - 1) * 0.65;
      this.drops.push({ x, z: this.next, type: "cone" });
      const safe = (lane + 1 + Math.floor(Math.random() * 2)) % 3;
      this.drops.push({
        x: (safe - 1) * 0.65,
        z: this.next,
        type: Math.random() < 0.09 ? "heart" : "star",
      });
      this.next += r.gap;
    }
    this.drops = this.drops.filter((d) => {
      if (d.z > this.distance) return true;
      if (Math.abs(d.x - this.x) < r.radius) {
        if (d.type === "cone") {
          if (!this.shield && !this.boost) {
            this.hp--;
            this.shield = r.shield;
          }
        } else if (d.type === "heart") this.hp = Math.min(r.hp, this.hp + 1);
        else {
          this.stars++;
          this.power = Math.min(r.charge, this.power + 1);
        }
      }
      return false;
    });
  }
}
