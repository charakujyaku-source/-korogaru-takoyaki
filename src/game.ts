import {
  recipeNames,
  type Recipe,
  gaugeScale,
  TakoyakiStats,
} from "./stats.ts";

export const rules = {
  step: 1 / 60,
  collapse: 0.5,
  rockLoss: 0.1,
  obstacleLoss: 0.2,
  crushShare: 0.5,
  ejectShare: 0.2,
  knockbackLoss: 0.2,
  knockbackTime: 0.42,
  rivalSpeedRatio: 0.2,
  carSpeedRatio: 0.38,
  cat: { mass: 6, unlock: 6 },
  stuckSpeed: 0.25,
  giantSizes: [24, 27, 30],
  fishSizes: [0.4, 0.8, 1.5, 3, 6, 12],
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
export const breakables = {
  car: { mass: 18, unlock: 25, ingredient: "iron" },
  cone: { mass: 2, unlock: 2, ingredient: "plastic" },
  rock: { mass: 2.5, unlock: 5, ingredient: "stone" },
} as const;
const progression = [
  {
    name: "高速道路",
    target: "flour",
    label: "小麦粉",
    mass: 1,
    count: 190,
    gap: 14,
    prep: 0,
  },
  {
    name: "商店街",
    target: "stall",
    label: "屋台",
    mass: 10,
    count: 19,
    gap: 16,
    prep: 10,
  },
  {
    name: "住宅街",
    target: "house",
    label: "家",
    mass: 30,
    count: 18,
    gap: 17,
    prep: 6,
  },
  {
    name: "大都市",
    target: "tower",
    label: "ビル",
    mass: 180,
    count: 29,
    gap: 20,
    prep: 6,
  },
  {
    name: "地球上",
    target: "mountain",
    label: "山",
    mass: 1000,
    count: 30,
    gap: 21,
    prep: 20,
  },
  {
    name: "宇宙",
    target: "planet",
    label: "惑星",
    mass: 10000,
    count: 20,
    gap: 22,
    prep: 10,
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
  | (typeof stages)[number]["target"]
  | "cone"
  | "rock"
  | "rival"
  | "car"
  | "cat"
  | "taiyaki";
export type Drop = {
  x: number;
  z: number;
  type: Kind;
  size?: number;
  recipe?: Recipe;
  direction?: number;
};
function pick<T>(items: readonly T[]): T {
  return items[Math.floor(Math.random() * items.length)];
}
export function highwayEncounter(lane = 0): Omit<Drop, "x" | "z"> {
  const roll = Math.random();
  if (roll < 0.27)
    return {
      type: "rival",
      recipe: pick(recipeNames),
      size: pick([0.8, 2.2, 4.5, 1.4]),
    };
  if (roll < 0.34)
    return {
      type: "rival",
      recipe: pick(recipeNames),
      size: pick(rules.giantSizes),
    };
  if (roll < 0.52) return { type: "taiyaki", size: pick(rules.fishSizes) };
  if (roll < 0.65) return { type: "car" };
  if (roll < 0.78)
    return {
      type: "cat",
      direction: Math.sign(lane) || (Math.random() < 0.5 ? -1 : 1),
    };
  return { type: Math.random() < 0.5 ? "rock" : "cone" };
}
// The encounter point is fixed so that a moving obstacle cannot block the safe lane.
export function catX(drop: Drop, ahead: number) {
  return drop.x - ((drop.direction ?? 1) * ahead) / 25;
}
export const highwayScale = (size: number) => 0.52 * Math.sqrt(size);
// z is the meeting point. Both objects reach it on the same simulation tick.
export function rivalMotion(distance: number, z: number, size: number) {
  const travel = distance * rules.rivalSpeedRatio;
  return {
    ahead: (z - distance) * (1 - rules.rivalSpeedRatio),
    rotation: -travel / (0.8 * highwayScale(size)),
  };
}
// Size is proportional to mass. Compare in fixed-point units before HUD rounding.
export function rivalOutcome(player: number, rival: number) {
  const a = Math.round(player * 1e10),
    b = Math.round(rival * 1e10);
  if (2 * b < a) return "crush";
  if (b < a) return "eject";
  if (b === a) return "tie";
  if (2 * b <= 3 * a) return "knockback";
  return "shattered";
}
export class Run {
  stats = new TakoyakiStats();
  x = 0;
  distance = 0;
  get collapsed() {
    return this.stats.size <= rules.collapse;
  }
  impact: {
    outcome: ReturnType<typeof rivalOutcome>;
    type: "rival" | "taiyaki" | "cat";
    time: number;
    side: number;
    x: number;
    size: number;
    recipe: Recipe;
  } | null = null;
  get airborne() {
    if (this.impact?.outcome !== "knockback" || this.collapsed) return 0;
    const u = Math.min(1, (this.time - this.impact.time) / rules.knockbackTime);
    return 4 * u * (1 - u);
  }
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
    const outcome = rivalOutcome(this.stats.size, size);
    return outcome === "tie"
      ? 0
      : outcome === "crush" || outcome === "eject"
        ? 1
        : -1;
  }
  isHazard(type: Kind, size = 0) {
    return (
      ((type === "rock" || type === "cone" || type === "car") &&
        this.stats.size < breakables[type].unlock) ||
      (type === "cat" && this.stats.size < rules.cat.unlock) ||
      ((type === "rival" || type === "taiyaki") &&
        this.compareRival(size) < 0) ||
      (this.preparing && type === this.level.target)
    );
  }
  get onEarth() {
    return this.level.target === "mountain";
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
    if (
      this.impact &&
      this.time - this.impact.time < 0.85 &&
      !this.stage &&
      !this.breach &&
      !this.ready
    ) {
      if (this.impact.type === "cat") return "猫を吹き飛ばした！";
      return {
        crush: "粉砕！ 相手の質量を50%吸収",
        eject: "場外！ 相手の質量を20%吸収",
        tie: "引き分け",
        knockback: "吹き飛ばされた！ 質量−20%",
        shattered: "粉砕された！",
      }[this.impact.outcome];
    }
    if (this.breach) return "ガードレール突破！";
    if (this.ready) return "商店街へ！";
    if (this.stats.stuck) return "たい焼きが50%以下で回転再開";
    if (this.preparing)
      return (
        this.level.previous.label + "を集めて" + this.level.label + "を避ける"
      );
    if (!this.stage)
      return this.stats.size >= breakables.rock.unlock
        ? "コーンと石も吸収可能"
        : this.stats.size >= breakables.cone.unlock
          ? "コーンも吸収可能"
          : "小麦粉と小さなたこ焼きを吸収";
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
          : highwayEncounter(hazard - 1)),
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
    const recoil =
      this.impact?.outcome === "knockback"
        ? -this.impact.side *
          2.6 *
          Math.max(0, 1 - (this.time - this.impact.time) / r.knockbackTime)
        : 0;
    if (this.ready) dir = Math.sign(this.x) || Math.sign(dir) || 1;
    this.x = Math.min(
      r.edge,
      Math.max(-r.edge, this.x + dt * (dir * r.steer * pace + recoil)),
    );
    if (this.ready && Math.abs(this.x) >= r.edge) {
      this.event = { x: this.x, time: this.time, type: "rail" };
      this.breach = r.breachTime;
      return;
    }
    const delta =
      dt *
      pace *
      (this.stats.stuck ? r.stuckSpeed : 1) *
      Math.min(r.limit, r.speed + this.distance * r.acceleration);
    this.distance += delta;
    if (!this.stats.stuck) this.spin += delta / (0.81 * this.scale);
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
      if (d.type === "cat" && !this.isHazard("cat")) {
        this.impact = {
          type: "cat",
          outcome: "eject",
          side: d.direction ?? 1,
          x: d.x,
          size: r.cat.mass * sizePerMass,
          time: this.time,
          recipe: "plain",
        };
        this.event = null;
        return;
      }
      if (d.type === "rival" || d.type === "taiyaki") {
        const rival = d.size!;
        const outcome = rivalOutcome(this.stats.size, rival);
        const side = Math.sign(d.x - this.x) || Math.sign(d.x) || 1;
        this.impact = {
          outcome,
          type: d.type,
          side,
          time: this.time,
          x: d.x,
          size: rival,
          recipe: d.recipe ?? "plain",
        };
        this.event = null;
        if (outcome === "tie") return;
        if (outcome === "shattered") {
          this.stats.size = 0;
          return;
        }
        if (outcome === "knockback") {
          this.stats.size = Number(
            (this.stats.size * (1 - r.knockbackLoss)).toFixed(10),
          );
          return;
        }
        this.stats.absorb(
          d.type,
          rival * (outcome === "crush" ? r.crushShare : r.ejectShare),
          d.recipe,
        );
      } else if (d.type === "cat" || this.isHazard(d.type)) {
        this.stats.size *=
          1 - (d.type === "rock" ? r.rockLoss : r.obstacleLoss);
        this.shield = r.flash;
        return;
      } else if (d.type === "cone" || d.type === "rock" || d.type === "car") {
        const item = breakables[d.type];
        this.stats.absorb(item.ingredient, item.mass * sizePerMass);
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
      if (
        (d.type !== "rival" && d.type !== "taiyaki") ||
        this.impact?.outcome === "crush"
      )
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
