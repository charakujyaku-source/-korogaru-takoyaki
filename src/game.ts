import {
  recipeNames,
  sizePerMass,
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
  lion: { repel: 135 },
  cat: { mass: 6, unlock: 6 },
  bomb: { unlock: 32, mass: 4 },
  crow: { repel: 28, unlock: 35, mass: 6 },
  powderFactor: 1.5,
  aunt: { loss: 0.2, track: 0.15, reach: 0.18 },
  previousChance: 0.4,
  scatter: { range: 0.74, offset: 15, variableGap: 0.48, tokenChance: 0.5 },
  stuckSpeed: 0.25,
  suburbSize: { min: 90, max: 220 },
  suburbGiantSize: { min: 240, max: 300 },
  marketSize: { min: 18, max: 80 },
  marketGiantSize: { min: 120, max: 250 },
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

export const breakables = {
  melon: { mass: 28, unlock: 50, ingredient: "melon" },
  dump: { mass: 90, unlock: 150, ingredient: "iron" },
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
    count: 79,
    gap: 16,
    prep: 10,
  },
  {
    name: "住宅街",
    target: "house",
    label: "家",
    mass: 30,
    count: 45,
    gap: 17,
    prep: 15,
  },
  {
    name: "大都市",
    target: "tower",
    label: "ビル",
    mass: 180,
    count: 72,
    gap: 20,
    prep: 18,
  },
  {
    name: "地球上",
    target: "mountain",
    label: "山",
    mass: 1000,
    count: 75,
    gap: 21,
    prep: 50,
  },
  {
    name: "宇宙",
    target: "planet",
    label: "惑星",
    mass: 10000,
    count: 50,
    gap: 22,
    prep: 25,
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
  | "melon"
  | "bomb"
  | "crow"
  | "aunt"
  | "cone"
  | "rock"
  | "rival"
  | "dump"
  | "lion"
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
  origin?: number;
  primary?: boolean;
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
function randomSize({ min, max }: { min: number; max: number }) {
  return min + Math.floor(Math.random() * (max - min + 1));
}
export function marketEncounter(): Omit<Drop, "x" | "z"> {
  const type = pick([
    "bomb",
    "crow",
    "aunt",
    "car",
    "rival",
    "giant",
    "taiyaki",
    "rock",
    "cone",
    "melon",
  ] as const);
  return districtDrop(type, rules.marketSize, rules.marketGiantSize);
}
export function suburbEncounter() {
  const type = pick([
    "rival",
    "giant",
    "taiyaki",
    "melon",
    "bomb",
    "lion",
    "dump",
  ] as const);
  if (type === "lion")
    return { type, direction: Math.random() < 0.5 ? -1 : 1 } as const;
  return districtDrop(type, rules.suburbSize, rules.suburbGiantSize);
}
function districtDrop(
  type: Kind | "giant",
  normal: typeof rules.marketSize,
  giant: typeof rules.marketGiantSize,
): Omit<Drop, "x" | "z"> {
  if (type === "rival" || type === "giant")
    return {
      type: "rival",
      size: randomSize(type === "giant" ? giant : normal),
      recipe: pick(recipeNames),
    };
  if (type === "taiyaki") return { type, size: randomSize(normal) };
  return { type };
}
// The encounter point is fixed so that a moving obstacle cannot block the safe lane.
export function catX(drop: Drop, ahead: number) {
  return drop.x - ((drop.direction ?? 1) * ahead) / 25;
}
export const highwayScale = (size: number) => 0.52 * Math.sqrt(size);
// Apply the same scale to the player and rivals within each district.
export function modelScale(size: number, stage: number) {
  if (!stage) return highwayScale(size);
  const { start, goal } = stages[stage];
  if (stage === 1) return Math.cbrt(size / start);
  return (
    Math.min(1, size / start) +
    Math.max(0, (size - start) / (goal - start)) * 0.85
  );
}
// z is the meeting point. Both objects reach it on the same simulation tick.
export function rivalMotion(
  distance: number,
  z: number,
  size: number,
  stage = 0,
) {
  const travel = distance * rules.rivalSpeedRatio;
  return {
    ahead: (z - distance) * (1 - rules.rivalSpeedRatio),
    rotation: -travel / (0.8 * modelScale(size, stage)),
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
    type: "rival" | "taiyaki" | "cat" | "crow" | "lion";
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
  vanished = false;
  stabbed = false;
  blast: { x: number; time: number } | null = null;
  notice: { text: string; time: number } | null = null;
  private notify(text: string) {
    this.notice = { text, time: this.time };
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
  isHazard(type: Kind, size = 0, player = this.stats.size) {
    if (type === "melon")
      return this.stats.isMelon || player < breakables.melon.unlock;
    if (type === "aunt") return true;
    if (type === "bomb") return player < rules.bomb.unlock;
    if (type === "crow") return player < rules.crow.repel;
    if (type === "lion") return player < rules.lion.repel;
    if (type === "cat") return player < rules.cat.unlock;
    if (type === "rock" || type === "cone" || type === "car" || type === "dump")
      return player < breakables[type].unlock;
    if (type === "rival" || type === "taiyaki") return size > player;
    return (
      this.stage > 0 && type === this.level.target && player < this.level.unlock
    );
  }
  get onEarth() {
    return this.level.target === "mountain";
  }
  get inSpace() {
    return this.level.target === "planet";
  }
  get scale() {
    return modelScale(
      this.stage > 1
        ? Math.min(this.stats.size, this.level.goal)
        : this.stats.size,
      this.stage,
    );
  }
  get objective() {
    if (this.notice && this.time - this.notice.time < 1.1 && !this.ready)
      return this.notice.text;
    if (
      this.impact &&
      this.time - this.impact.time < 0.85 &&
      this.stage <= 2 &&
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
    this.notice = null;
    this.impact = null;
    this.blast = null;

    this.next = this.distance + 20 * rules.spacing;
  }
  private scatterItems(first: boolean, current: Kind) {
    const cfg = rules.scatter;
    const x = first ? 0 : (Math.random() * 2 - 1) * cfg.range;
    const z = this.next;
    this.drops.push({ x, z, type: current, primary: true });
    const extras: Omit<Drop, "x" | "z">[] = [];
    if (this.preparing || Math.random() < rules.previousChance)
      extras.push({
        type: this.preparing ? this.level.target : this.level.previous.target,
      });
    if (!first && this.stage === 1) extras.push(marketEncounter());
    if (!first && this.stage === 2) extras.push(suburbEncounter());
    if (extras.length === 2 && Math.random() < 0.5) extras.reverse();
    // Offset secondary items along the road and keep the approach to the main pickup clear.
    let priorX = 0;
    for (const [i, item] of extras.entries()) {
      const side =
        Math.abs(x) < 0.15 ? (Math.random() < 0.5 ? -1 : 1) : -Math.sign(x);
      const clearance = item.type === "aunt" ? 0.79 : 0.61;
      const near = side * Math.min(rules.edge, x * side + clearance);
      const edge = side * rules.edge;
      const far = near + Math.random() * (edge - near);
      const other =
        i === 0
          ? far
          : Math.abs(edge - priorX) > Math.abs(near - priorX)
            ? edge
            : near;
      const depth = first
        ? 0
        : extras.length === 1
          ? 3 + Math.random() * (cfg.offset - 3)
          : 3 + i * 8 + Math.random() * 4;
      this.drops.push({ ...item, x: other, z: z + depth });
      priorX = other;
    }
    if (first || Math.random() < cfg.tokenChance) {
      const drift = (Math.random() - 0.5) * 0.55;
      this.tokens.push({
        x: Math.max(-rules.edge, Math.min(rules.edge, x + drift)),
        z: z - 8 - Math.random() * 15,
      });
    }
  }
  private spawn() {
    const first = this.row === 0;
    const current = this.preparing
      ? this.level.previous.target
      : this.level.target;
    if (!this.stage) {
      const lane = first ? 1 : Math.floor(Math.random() * 3);
      const x =
        (lane - 1) * 0.65 +
        (first ? 0 : (Math.random() * 2 - 1) * rules.laneJitter);
      this.drops.push({ x, z: this.next, type: current });
      if (!first) {
        const other = (lane + 1 + Math.floor(Math.random() * 2)) % 3;
        this.drops.push({
          x: (other - 1) * 0.65,
          z: this.next,
          ...highwayEncounter(other - 1),
        });
      }
      if (this.row % 2 === 0)
        this.tokens.push({ x, z: this.next - 4.5 * rules.spacing });
    } else {
      this.scatterItems(first, current);
    }
    this.row++;
    if (this.stage) {
      const cfg = rules.scatter;
      const tail = this.drops.at(-1)!.z - this.next;
      const minimum = tail + (2 * cfg.range * rules.limit) / rules.steer;
      const spread = Math.min(
        this.level.gap * cfg.variableGap,
        this.level.gap - minimum,
      );
      this.next += this.level.gap + (2 * Math.random() - 1) * spread;
      return;
    }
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
    for (const d of this.drops) {
      if (d.type !== "aunt" || d.z - this.distance > 55) continue;
      const home = (d.origin ??= d.x);
      const reach = r.aunt.reach;
      const target = Math.max(home - reach, Math.min(home + reach, this.x));
      d.x += Math.max(
        -r.aunt.track * dt,
        Math.min(r.aunt.track * dt, target - d.x),
      );
    }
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
      if (d.type === "melon" && this.stats.isMelon) {
        this.vanished = true;
        this.stats.size = 0;
        this.event = null;
        return;
      }
      if (this.boost && this.isHazard(d.type, d.size) && d.type !== "melon")
        continue;
      if (d.type === "aunt") {
        this.stabbed = this.stats.foodShare >= 0.5;
        if (this.stabbed) this.stats.size = 0;
        else {
          this.stats.remove(this.stats.size * r.aunt.loss, ["flour", "sauce"]);
          this.shield = r.flash;
          this.notify("大阪のおばちゃんに奪われた！ −20%");
        }
        return;
      }
      let effective = this.stats.size;
      const usePowder =
        !this.boost &&
        this.isHazard(d.type, d.size) &&
        this.stats.powderMass >= 1;
      if (usePowder) {
        effective *= r.powderFactor;
        this.stats.remove(sizePerMass, ["powder"]);
        this.notify("火薬 −1　衝突サイズ ×1.5");
      }
      if (d.type === "bomb") {
        this.blast = { time: this.time, x: d.x };
        if (!usePowder)
          this.notify(
            effective >= r.bomb.unlock
              ? "爆発に耐えた！ 火薬＋4"
              : "爆発！ サイズ−20%",
          );
      }
      if (
        (d.type === "lion" && effective >= r.lion.repel) ||
        (d.type === "cat" && effective >= r.cat.unlock) ||
        (d.type === "crow" &&
          effective >= r.crow.repel &&
          effective < r.crow.unlock)
      ) {
        this.impact = {
          type: d.type,
          outcome: "eject",
          side: d.direction ?? (Math.sign(d.x) || 1),
          x: d.x,
          size: d.type === "lion" ? 0 : r[d.type].mass * sizePerMass,
          time: this.time,
          recipe: "plain",
        };
        if (d.type === "lion")
          this.notify(
            (usePowder ? "火薬 −1　" : "") + "ライオンを跳ね返した！",
          );
        if (d.type === "crow")
          this.notify((usePowder ? "火薬 −1　" : "") + "カラスを跳ね返した！");
        this.event = null;
        return;
      }
      if (d.type === "melon") {
        const source = this.stats.convertToMelon();
        const broken = effective >= breakables.melon.unlock;
        if (broken)
          this.stats.absorb("melon", breakables.melon.mass * sizePerMass);
        else if (!this.boost) {
          this.stats.size *= 1 - r.obstacleLoss;
          this.shield = r.flash;
        }
        this.notify(
          source +
            "をスイカに変換！" +
            (this.stats.isMelon ? "　スイカ化！" : ""),
        );
        if (!broken) return;
      } else if (d.type === "rival" || d.type === "taiyaki") {
        const rival = d.size!;
        const outcome = rivalOutcome(effective, rival);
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
      } else if (
        d.type === "cat" ||
        d.type === "lion" ||
        this.isHazard(d.type, d.size, effective)
      ) {
        this.stats.size *=
          1 - (d.type === "rock" ? r.rockLoss : r.obstacleLoss);
        this.shield = r.flash;
        return;
      } else if (d.type === "bomb" || d.type === "crow") {
        this.stats.absorb(
          d.type === "bomb" ? "powder" : "crow",
          r[d.type].mass * sizePerMass,
        );
        if (d.type === "crow") this.notify("カラスを吸収！");
      } else if (
        d.type === "cone" ||
        d.type === "rock" ||
        d.type === "car" ||
        d.type === "dump"
      ) {
        const item = breakables[d.type];
        this.stats.absorb(item.ingredient, item.mass * sizePerMass);
      } else {
        const item =
          d.type === this.level.previous.target
            ? this.level.previous
            : this.level;
        this.stats.absorb(d.type === "house" ? "wood" : d.type, item.gain);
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
