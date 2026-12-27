import { TakoyakiStats } from "./stats.ts";
import { grade } from "./terrain.ts";

export const rules = {
  step: 1 / 60,
  hp: 3,
  speed: 11,
  limit: 18,
  acceleration: 0.011,
  hillFactor: 0.52,
  steer: 2.1,
  shield: 1.3,
  edge: 0.85,
  breachTime: 0.7,
};
export const stages = [
  {
    name: "商店街",
    target: "flour",
    label: "小麦粉",
    start: 1,
    gain: 0.5,
    count: 4,
    gap: 14,
  },
  {
    name: "住宅街",
    target: "house",
    label: "家",
    start: 3,
    gain: 3,
    count: 5,
    gap: 17,
  },
  {
    name: "大都市",
    target: "tower",
    label: "ビル",
    start: 18,
    gain: 18,
    count: 5,
    gap: 20,
  },
  {
    name: "宇宙",
    target: "planet",
    label: "惑星",
    start: 108,
    gain: 108,
    count: 6,
    gap: 22,
  },
] as const;
export type Kind = (typeof stages)[number]["target"] | "cone";
export type Drop = { x: number; z: number; type: Kind };
export class Run {
  stats = new TakoyakiStats();
  x = 0;
  distance = 0;
  hp = rules.hp;
  shield = 0;
  next = 18;
  drops: Drop[] = [];
  stage = 0;
  taken = 0;
  total = 0;
  breach = 0;
  won = false;
  time = 0;
  spin = 0;
  event: { time: number; x: number; type: Kind | "rail" } | null = null;
  private row = 0;
  get level() {
    return stages[this.stage];
  }
  get ready() {
    return !this.stage && this.stats.size >= stages[1].start;
  }
  get score() {
    return Math.floor(this.distance) + this.total * 100;
  }
  get progress() {
    return this.taken / this.level.count;
  }
  get scale() {
    return 1 + this.progress * 0.85;
  }
  get objective() {
    if (this.breach) return "ガードレール突破！";
    if (this.ready) return "← 左右どちらかの端へ進んで突破 →";
    return (
      this.level.label +
      "を" +
      (this.stage ? "取り込む" : "集める") +
      "　" +
      this.taken +
      " / " +
      this.level.count
    );
  }
  private advance() {
    this.drops = [];
    this.x = 0;
    this.row = 0;
    if (this.stage === stages.length - 1) {
      this.won = true;
      return;
    }
    this.stage++;
    this.taken = 0;
    this.next = this.distance + 20;
  }
  private spawn() {
    // A fixed introduction gives the player time to learn each new target.
    const lane =
      this.row === 0
        ? 1
        : this.row === 1
          ? 0
          : this.row === 2
            ? 2
            : Math.floor(Math.random() * 3);
    this.drops.push({
      x: (lane - 1) * 0.65,
      z: this.next,
      type: this.level.target,
    });
    if (!this.stage && this.row > 0) {
      const hazard = (lane + 1 + Math.floor(Math.random() * 2)) % 3;
      this.drops.push({ x: (hazard - 1) * 0.65, z: this.next, type: "cone" });
    }
    this.row++;
    this.next += this.level.gap;
  }
  tick(dir: number) {
    if (this.won || !this.hp) return;
    const r = rules,
      dt = r.step;
    this.time += dt;
    if (this.breach) {
      this.breach = Math.max(0, this.breach - dt);
      if (!this.breach) this.advance();
      return;
    }
    this.shield = Math.max(0, this.shield - dt);
    this.x = Math.min(r.edge, Math.max(-r.edge, this.x + dir * dt * r.steer));
    if (this.ready && Math.abs(this.x) >= r.edge) {
      this.event = { x: this.x, time: this.time, type: "rail" };
      this.breach = r.breachTime;
      return;
    }
    const delta =
      dt *
      Math.min(r.limit, r.speed + this.distance * r.acceleration) *
      (this.stage ? 1 : 1 - r.hillFactor * grade(this.distance));
    this.distance += delta;
    this.spin += delta / (0.81 * this.scale);
    if (this.ready) return;
    while (this.next < this.distance + 90) this.spawn();
    while (this.drops.length && this.drops[0].z <= this.distance) {
      const d = this.drops.shift()!;
      const hitRadius =
        (d.type === "cone" ? 0.27 : this.stage ? 0.42 : 0.31) +
        0.1 * this.progress;
      if (Math.abs(d.x - this.x) > hitRadius) continue;
      if (d.type === "cone") {
        if (!this.shield) {
          this.hp--;
          this.shield = r.shield;
        }
        if (!this.hp) return;
        continue;
      }
      this.total++;
      this.taken++;
      this.event = { x: d.x, time: this.time, type: d.type };
      this.stats.size = this.level.start + this.level.gain * this.taken;
      if (this.taken === this.level.count) {
        this.drops = [];
        if (this.stage) this.advance();
        return;
      }
    }
  }
}
