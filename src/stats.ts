export const ingredients = {
  flour: ["小麦粉", "#ffe4a6"],
  sauce: ["ソース", "#c66a42"],
  house: ["家", "#ff8681"],
  tower: ["ビル", "#72caff"],
  mountain: ["山", "#64d6a1"],
  planet: ["惑星", "#c89aff"],
} as const;
export type Ingredient = keyof typeof ingredients;
export const gaugeScale = { octopus: 3 };
export const displaySize = (n: number) => Number(n.toFixed(2));
export const formatSize = (n: number) => displaySize(n) + "倍";

export class TakoyakiStats {
  octopus = 0;
  status = "純粋なたこ焼き";
  size = 1;
  // Fractions survive uniform damage. Growth mixes components by absorbed size.
  fractions: Record<Ingredient, number> = {
    flour: 0.9,
    sauce: 0.1,
    house: 0,
    tower: 0,
    mountain: 0,
    planet: 0,
  };
  absorb(type: Ingredient | "rival", gain: number) {
    const size = this.size + gain;
    for (const key of Object.keys(ingredients) as Ingredient[]) {
      const share =
        type === "rival"
          ? key === "flour"
            ? 0.9
            : key === "sauce"
              ? 0.1
              : 0
          : Number(type === key);
      this.fractions[key] =
        (this.size * this.fractions[key] + gain * share) / size;
    }
    // Avoid missing an exact stage threshold after repeated 0.1 gains.
    this.size = Number(size.toFixed(10));
  }
}
