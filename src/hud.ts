import {
  gaugeScale,
  ingredients,
  formatSize,
  type Ingredient,
  type TakoyakiStats,
} from "./stats.ts";

const panel = document.querySelector<HTMLElement>("#stats")!;
function gauge(selector: string) {
  const row = panel.querySelector(selector)!;
  const fill = row.querySelector("i")!;
  const number = row.querySelector("b")!;
  return (label: string, width: number, left = 0) => {
    if (number.textContent === label && fill.style.width === width + "%")
      return;
    number.textContent = label;
    fill.style.width = Math.min(100, Math.max(0, width)) + "%";
    fill.style.left = left + "%";
  };
}
const size = gauge(".size");
const mix = panel.querySelector<HTMLElement>(".mix")!;
const legend = panel.querySelector<HTMLElement>(".legend")!;
let lastMix = "";
function composition(stats: TakoyakiStats) {
  const values = stats.fractions;
  const signature = JSON.stringify(values);
  if (signature === lastMix) return;
  lastMix = signature;
  const keys = (Object.keys(ingredients) as Ingredient[]).filter(
    (key) => values[key] > 0,
  );
  mix.replaceChildren();
  legend.replaceChildren();
  const labels = [];
  for (const key of keys) {
    const [name, color] = ingredients[key];
    const part = document.createElement("i");
    part.style.background = color;
    part.style.flex = String(values[key]);
    mix.append(part);
    const percent = values[key] * 100;
    const label =
      name + " " + (percent < 0.1 ? "<0.1" : Number(percent.toFixed(1))) + "%";
    labels.push(label);
    const entry = document.createElement("div");
    entry.style.setProperty("--swatch", color);
    entry.textContent = label;
    legend.append(entry);
  }
  mix.setAttribute("aria-label", labels.join("、"));
}
const octopus = gauge(".octopus");
const powder = panel.querySelector<HTMLElement>("#powder")!;
const status = panel.querySelector(".status")!;

export function updateStats(stats: TakoyakiStats, goal: number) {
  size(formatSize(stats.size), (100 * stats.size) / goal);
  composition(stats);
  const uses = Math.floor(stats.powderMass);
  powder.hidden = uses === 0;
  const text = "火薬　残り" + uses + "回";
  if (powder.textContent !== text) powder.textContent = text;
  octopus(String(stats.octopus), (100 * stats.octopus) / gaugeScale.octopus);
  if (status.textContent !== stats.status) status.textContent = stats.status;
}
