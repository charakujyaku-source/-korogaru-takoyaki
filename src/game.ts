import { displaySize, gaugeScale, TakoyakiStats } from "./stats.ts";

export const rules = {
  step: 1 / 60,
  collapse: 0.5,
  rockLoss: 0.1,
  obstacleLoss: 0.2,
  rivalSpeedRatio: 0.2,
  speed: 33,
  limit: 54,
  acceleration: 0.011,

  // At triple speed, 3.75x spacing yields 20% fewer rows per second.
  spacing: 3.75,
  lookAhead: 130,
  gapVariation: 0.35,
  laneJitter: 0.06,
  steer: 2.1,
  boostSeconds: 3,
  boostFactor: 1.55,
  takoReach: 0.37,
  flash: 0.35,
  edge: 0.85,
  breachTime: 0.7,
};
const sizePerMass = 0.1;
const progression = [
  {
    name: "高速道路",
    target: "flour",
    label: "小麦粉",
    mass: 1,
    count: 40,
    gap: 14,
    prep: 0,
  },
  {
    name: "住宅街",
    target: "house",
    label: "家",
    mass: 30,
    count: 8,
    gap: 17,
    prep: 20,
  },
  {
    name: "大都市",
    target: "tower",
    label: "ビル",
    mass: 180,
    count: 8,
    gap: 20,
    prep: 4,
  },
  {
    name: "地球上",
    target: "mountain",
    label: "山",
    mass: 1000,
    count: 9,
    gap: 21,
    prep: 4,
  },
  {
    name: "宇宙",
    target: "planet",
    label: "惑星",
    mass: 10000,
    count: 10,
    gap: 22,
    prep: 4,
  },
] as const;

// Each stage starts at the previous goal. Keep all thresholds derived from the item gains.
function buildStages() {
  let goal = 1;
  const levels = progression.map((item) => ({
    ...item,
    gain: item.mass * sizePerMass,
  }));
  return levels.map((level, i) => {
    const start = goal;
    const previous = levels[Math.max(0, i - 1)];
    const unlock = start + previous.gain * level.prep;
    goal = unlock + level.gain * level.count;
    return {
      ...level,
      gap: level.gap * rules.spacing,
      start,
      previous,
      unlock,
      goal,
    };
  });
}
export const stages = buildStages();
export type Kind =
  (typeof stages)[number]["target"] | "cone" | "rock" | "rival";
export type Drop = { x: number; z: number; type: Kind; size?: number };
export const highwayScale = (size: number) => Math.sqrt(size);
// z is the meeting point. Both objects reach it on the same simulation tick.
export function rivalMotion(distance: number, z: number, size: number) {
  const travel = distance * rules.rivalSpeedRatio;
  return {
    ahead: (z - distance) * (1 - rules.rivalSpeedRatio),
    rotation: -travel / (0.8 * highwayScale(size)),
  };
}
export class Run {
  stats = new TakoyakiStats();
  x = 0;
  distance = 0;
  get collapsed() {
    return this.stats.size <= rules.collapse;
  }
  victorSize = 0;
  shield = 0;
  next = 18 * rules.spacing;
  drops: Drop[] = [];
  stage = 0;

  tokens: { x: number; z: number }[] = [];
  boost = 0;
  get charged() {
    return (
      this.stats.octopus >= gaugeScale.octopus &&
      !this.boost &&
      !this.ready &&
      !this.collapsed &&
      !this.won
    );
  }
  dash() {
    if (!this.charged) return false;
    this.stats.octopus = 0;
    this.boost = rules.boostSeconds;
    return true;
  }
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
    return Math.min(
      1,
      Math.max(
        0,
        (this.stats.size - this.level.start) /
          (this.level.goal - this.level.start),
      ),
    );
  }
  get preparing() {
    return this.stage > 0 && this.stats.size < this.level.unlock;
  }
  compareRival(size: number) {
    return Math.sign(displaySize(this.stats.size) - displaySize(size));
  }
  isHazard(type: Kind, size = 0) {
    return (
      type === "rock" ||
      type === "cone" ||
      (type === "rival" && this.compareRival(size) < 0) ||
      (this.preparing && type === this.level.target)
    );
  }
  get inSpace() {
    return this.level.target === "planet";
  }
  get scale() {
    return this.stage
      ? Math.min(1, this.stats.size / this.level.start) + this.progress * 0.85
      : highwayScale(this.stats.size);
  }
  get objective() {
    if (this.breach) return "ガードレール突破！";
    if (this.ready) return "← 左右どちらかの端へ進んで突破 →";
    if (this.preparing)
      return (
        this.level.previous.label + "を集めて" + this.level.label + "を避ける"
      );
    if (!this.stage) return "小麦粉と小さなたこ焼きを吸収";
    return this.level.label + "を取り込む";
  }
  private advance() {
    this.tokens = [];
    this.drops = [];
    this.x = 0;
    this.row = 0;
    if (this.stage === stages.length - 1) {
      this.won = true;
      return;
    }
    this.stage++;

    this.next = this.distance + 20 * rules.spacing;
  }
  private spawn() {
    // Keep the opening pickup accessible without steering.
    const first = this.row === 0;
    const lane = first ? 1 : Math.floor(Math.random() * 3);
    const jitter = first ? 0 : (2 * Math.random() - 1) * rules.laneJitter;
    this.drops.push({
      x: (lane - 1) * 0.65 + jitter,
      z: this.next,
      type: this.preparing ? this.level.previous.target : this.level.target,
    });
    if (this.preparing || (!this.stage && this.row > 0)) {
      const hazard = (lane + 1 + Math.floor(Math.random() * 2)) % 3;
      this.drops.push({
        x: (hazard - 1) * 0.65,
        z: this.next,
        ...(this.preparing
          ? { type: this.level.target }
          : Math.random() < 0.5
            ? {
                type: "rival" as const,
                size: [0.8, 2.2, 4.5, 1.4][Math.floor(Math.random() * 4)],
              }
            : {
                type:
                  Math.random() < 0.5 ? ("rock" as const) : ("cone" as const),
              }),
      });
    }
    // A floating token lines up with the next safe pickup.
    if (this.row % 2 === 0)
      this.tokens.push({
        x: (lane - 1) * 0.65 + jitter,
        z: this.next - 4.5 * rules.spacing,
      });
    this.row++;
    // Allow a full change of lanes at the fastest speed within this gap.
    const farEnd = this.next + this.level.gap * (1 + rules.gapVariation);
    const speed = Math.min(
      rules.limit,
      rules.speed + rules.acceleration * farEnd,
    );
    const minimum = (speed * (1.3 + 2 * rules.laneJitter)) / rules.steer;
    const spread = Math.min(
      this.level.gap * rules.gapVariation,
      this.level.gap - minimum,
    );
    this.next += this.level.gap + (2 * Math.random() - 1) * spread;
  }
  tick(dir: number) {
    if (this.won || this.collapsed) return;
    const r = rules,
      dt = r.step;
    this.time += dt;
    this.boost = Math.max(0, this.boost - dt);
    const pace = this.boost ? r.boostFactor : 1;
    if (this.breach) {
      this.breach = Math.max(0, this.breach - dt);
      if (!this.breach) this.advance();
      return;
    }
    this.shield = Math.max(0, this.shield - dt);
    this.x = Math.min(
      r.edge,
      Math.max(-r.edge, this.x + dir * dt * r.steer * pace),
    );
    if (this.ready && Math.abs(this.x) >= r.edge) {
      this.event = { x: this.x, time: this.time, type: "rail" };
      this.breach = r.breachTime;
      return;
    }
    const delta =
      dt * pace * Math.min(r.limit, r.speed + this.distance * r.acceleration);
    this.distance += delta;
    this.spin += delta / (0.81 * this.scale);
    if (this.ready) return;
    while (this.next < this.distance + rules.lookAhead) this.spawn();
    while (this.tokens.length && this.tokens[0].z <= this.distance) {
      const token = this.tokens.shift()!;
      if (
        Math.abs(token.x - this.x) < r.takoReach &&
        this.stats.octopus < gaugeScale.octopus
      ) {
        this.stats.octopus++;
      }
    }
    while (this.drops.length && this.drops[0].z <= this.distance) {
      const d = this.drops.shift()!;
      const hitRadius = this.preparing
        ? 0.32
        : (d.type === "cone" ? 0.27 : this.stage ? 0.42 : 0.31) +
          0.1 * this.progress;
      if (Math.abs(d.x - this.x) > hitRadius) continue;
      // Resolve just one collision per row, even when radii overlap.
      this.drops = this.drops.filter((other) => other.z !== d.z);
      if (this.boost && this.isHazard(d.type, d.size)) continue;
      if (d.type === "rival") {
        const rival = d.size!;
        const result = this.compareRival(rival);
        if (result === 0) return;
        if (result < 0) {
          this.victorSize = rival + this.stats.size;
          this.stats.size = 0;
          return;
        }
        this.stats.absorb("rival", rival);
      } else if (
        d.type === "rock" ||
        d.type === "cone" ||
        this.isHazard(d.type)
      ) {
        this.stats.size *=
          1 - (d.type === "rock" ? r.rockLoss : r.obstacleLoss);
        this.shield = r.flash;
        return;
      } else {
        const prep = this.preparing;
        this.stats.absorb(
          d.type,
          prep ? this.level.previous.gain : this.level.gain,
        );
        if (prep && !this.preparing)
          this.drops = this.drops.filter(
            (item) => item.type === this.level.target,
          );
      }
      this.total++;
      this.event = { x: d.x, time: this.time, type: d.type };
      if (this.stats.size >= this.level.goal) {
        this.tokens = [];
        this.drops = [];
        if (this.stage) this.advance();
      }
      return;
    }
  }
}
