import { gaugeScale, moistureBar, type TakoyakiStats } from "./stats.ts";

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
const moisture = gauge(".moisture");
const octopus = gauge(".octopus");
const status = panel.querySelector(".status")!;

export function updateStats(stats: TakoyakiStats, goal: number) {
  size(String(stats.size) + "倍", (100 * stats.size) / goal);
  const water = stats.moisture;
  const bar = moistureBar(water);
  moisture((water > 0 ? "+" : "") + water, bar.width, bar.left);
  octopus(String(stats.octopus), (100 * stats.octopus) / gaugeScale.octopus);
  if (status.textContent !== stats.status) status.textContent = stats.status;
}
