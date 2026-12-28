export const sizePerMass = 0.1;
export const ingredients = {
  melon: ["スイカ", "#85df40"],
  powder: ["火薬", "#dc86ff"],
  crow: ["カラス", "#8890ff"],
  flour: ["小麦粉", "#ffe4a6"],
  sauce: ["ソース", "#c66a42"],
  plastic: ["プラスチック", "#ff5739"],
  iron: ["鉄", "#c9d4df"],
  taiyaki: ["たい焼き", "#e99133"],
  stone: ["岩石", "#98afcd"],
  stall: ["屋台", "#ffc136"],
  house: ["家", "#ff8681"],
  tower: ["ビル", "#72caff"],
  mountain: ["山", "#64d6a1"],
  planet: ["惑星", "#c89aff"],
} as const;
export type Ingredient = keyof typeof ingredients;
export type Mix = Partial<Record<Ingredient, number>>;
export const recipes = {
  plain: { flour: 0.9, sauce: 0.1 },
  saucy: { flour: 0.5, sauce: 0.5 },
  plastic: { plastic: 0.7, flour: 0.25, sauce: 0.05 },
  stone: { stone: 0.7, flour: 0.25, sauce: 0.05 },
} as const;
export type Recipe = keyof typeof recipes;
export const recipeNames = Object.keys(recipes) as Recipe[];
export const gaugeScale = { octopus: 3 };
export const displaySize = (n: number) => Number(n.toFixed(2));
export const formatSize = (n: number) => displaySize(n) + "倍";
const extras = [
  "melon",
  "powder",
  "crow",
  "iron",
  "taiyaki",
  "plastic",
  "stone",
  "stall",
  "house",
  "tower",
  "mountain",
  "planet",
] as const;
export function dominant(mix: Mix) {
  let top: Ingredient = "flour";
  let share = 0;
  for (const k of extras)
    if ((mix[k] ?? 0) > share) {
      top = k;
      share = mix[k]!;
    }
  if (!share && (mix.sauce ?? 0) >= 0.2) return "sauce";
  return top;
}
export class TakoyakiStats {
  octopus = 0;
  size = 1;
  fractions: Record<Ingredient, number> = {
    ...recipes.plain,
    melon: 0,
    powder: 0,
    crow: 0,
    plastic: 0,
    stone: 0,
    iron: 0,
    taiyaki: 0,
    stall: 0,
    house: 0,
    tower: 0,
    mountain: 0,
    planet: 0,
  };
  get foodShare() {
    return Number((this.fractions.flour + this.fractions.sauce).toFixed(12));
  }
  get powderMass() {
    return Number(
      ((this.fractions.powder * this.size) / sizePerMass).toFixed(8),
    );
  }
  // Remove the preferred ingredients first, then draw any shortfall
  // proportionally from the rest. Re-normalise against the remaining size.
  remove(amount: number, preferred: Ingredient[]) {
    const f = this.fractions;
    const share = preferred.reduce((sum, k) => sum + f[k], 0);
    const loss = amount / this.size;
    const preferredLoss = Math.min(share, loss);
    for (const key of Object.keys(f) as Ingredient[]) {
      const first = preferred.includes(key);
      const group = first ? share : 1 - share;
      const taken = first ? preferredLoss : loss - preferredLoss;
      if (group > 0) f[key] *= Math.max(0, 1 - taken / group) / (1 - loss);
    }
    this.size = Number((this.size - amount).toFixed(10));
  }
  get isMelon() {
    return Number(this.fractions.melon.toFixed(12)) >= 0.5;
  }
  convertToMelon() {
    const candidates = (Object.keys(ingredients) as Ingredient[]).filter(
      (k) => k !== "melon" && this.fractions[k] > 0,
    );
    const selected = candidates[Math.floor(Math.random() * candidates.length)];
    this.fractions.melon += this.fractions[selected];
    this.fractions[selected] = 0;
    return ingredients[selected][0];
  }
  get stuck() {
    return Number(this.fractions.taiyaki.toFixed(12)) > 0.5;
  }
  get status() {
    if (this.isMelon) return "スイカ";
    if (this.stuck) return "たい焼き化・転がれない";
    const k = dominant(this.fractions);
    if (k === "flour") return "純粋なたこ焼き";
    if (k === "sauce") return "濃厚ソースたこ焼き";
    return ingredients[k][0] + "入りたこ焼き";
  }
  absorb(type: Ingredient | "rival", gain: number, recipe: Recipe = "plain") {
    const size = this.size + gain;
    const source: Mix = type === "rival" ? recipes[recipe] : { [type]: 1 };
    for (const key of Object.keys(ingredients) as Ingredient[]) {
      this.fractions[key] =
        (this.size * this.fractions[key] + gain * (source[key] ?? 0)) / size;
    }
    this.size = Number(size.toFixed(10));
  }
}
