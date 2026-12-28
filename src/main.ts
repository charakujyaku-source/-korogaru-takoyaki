import { formatSize } from "./stats.ts";
import { updateStats } from "./hud.ts";
import "./style.css";
import { Run, rules } from "./game.ts";
import { draw } from "./draw.ts";
const el = (s: string) => document.querySelector<HTMLElement>(s)!;
const dash = document.querySelector<HTMLButtonElement>("#dash")!;
const start = el("#start"),
  mission = el("#mission"),
  pause = el("#pause"),
  best = el("#best");
let mode = "title",
  g = new Run(),
  record = 0,
  touch = 0,
  muted = false,
  ctx: AudioContext | undefined;
const keys = new Set<string>();
const key = "korogaru-takoyaki:coast-best";
try {
  record = Number(localStorage.getItem(key)) || 0;
} catch {}
function beep(freq: number) {
  if (!ctx || muted) return;
  const o = ctx.createOscillator(),
    v = ctx.createGain();
  o.frequency.value = freq;
  v.gain.value = 0.07;
  v.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.15);
  o.connect(v).connect(ctx.destination);
  o.start();
  o.stop(ctx.currentTime + 0.16);
}
function screen(next: string) {
  mode = next;
  keys.clear();
  touch = 0;
  document.body.classList.toggle("won", g.won);
  el("small").textContent = g.won ? "BLACK HOLE" : "ROLLING TAKOYAKI PIPI";
  const playing = mode === "play";
  el("section").hidden = el("footer").hidden = playing;
  document.body.classList.toggle("playing", playing);
  dash.hidden = !playing;
  pause.hidden = mission.hidden = !playing;
  el("#stats").hidden = !playing;
  best.textContent = "BEST  " + record + " pt";
  if (!playing && mode !== "title") {
    el("h1").textContent =
      mode === "pause"
        ? "ひと休み"
        : g.won
          ? "ブラックホール誕生！"
          : g.vanished
            ? "相互消滅"
            : g.stabbed
              ? "つまようじ！"
              : "たこ焼き崩壊";
    el("#score").textContent =
      Math.floor(g.distance) +
      " m　" +
      formatSize(g.stats.size) +
      "　" +
      g.score +
      " pt";
    if (g.collapsed)
      el("small").textContent = g.vanished
        ? "スイカ同士が衝突！"
        : g.stabbed
          ? "つまようじで刺された！"
          : g.impact?.outcome === "shattered"
            ? g.impact.type === "taiyaki"
              ? "大きなたい焼きに粉砕された！"
              : "大きなたこ焼きに粉砕された！"
            : "GAME OVER";
    start.textContent = mode === "pause" ? "▶　再開" : "▶　もう一度";
  }
}
screen("title");
function launch() {
  if (!ctx && window.AudioContext) ctx = new AudioContext();
  void ctx?.resume();
  if (mode !== "pause") g = new Run();
  screen("play");
  beep(520);
}
start.onclick = launch;
function activate() {
  if (mode === "play" && g.dash()) beep(1120);
}
dash.onclick = activate;
pause.onclick = () => screen("pause");

el("#sound").onclick = () => {
  muted = !muted;
  el("#sound").textContent = muted ? "×" : "♪";
  beep(610);
};
el("#full").hidden = !document.fullscreenEnabled;
el("#full").onclick = () => {
  void (
    document.fullscreenElement
      ? document.exitFullscreen()
      : document.documentElement.requestFullscreen()
  ).catch(() => {});
};
addEventListener("keydown", (e) => {
  if (["Space", "ArrowLeft", "ArrowRight"].includes(e.code)) e.preventDefault();
  if (e.repeat) return;
  keys.add(e.code);
  if (e.code === "Escape" || e.code === "KeyP") {
    if (mode === "play") screen("pause");
    else if (mode === "pause") launch();
  } else if (e.code === "Space" && mode !== "play") launch();
  else if (e.code === "Space" || e.code === "KeyB") activate();
});
addEventListener("keyup", (e) => keys.delete(e.code));
addEventListener("blur", () => {
  if (mode === "play") screen("pause");
});
const canvas = document.querySelector("canvas")!;
function steer(e: PointerEvent) {
  touch = e.clientX < innerWidth / 2 ? -1 : 1;
}
canvas.onpointerdown = (e) => {
  canvas.setPointerCapture(e.pointerId);
  steer(e);
};
canvas.onpointermove = (e) => {
  if (canvas.hasPointerCapture(e.pointerId)) steer(e);
};
canvas.onlostpointercapture = () => (touch = 0);
if (matchMedia("(pointer:coarse)").matches)
  el("p").textContent = "左右長押しで移動　タコを集めてダッシュ";
let last = performance.now(),
  acc = 0;
function frame(now: number) {
  acc += Math.min(0.2, (now - last) / 1000);
  last = now;
  while (acc >= rules.step) {
    acc -= rules.step;
    if (mode !== "play") continue;
    const before = g.stats.size,
      tako = g.stats.octopus,
      event = g.event;
    g.tick(
      touch ||
        Number(keys.has("KeyD") || keys.has("ArrowRight")) -
          Number(keys.has("KeyA") || keys.has("ArrowLeft")),
    );
    if (tako < g.stats.octopus) beep(g.charged ? 1240 : 970);
    if (before !== g.stats.size || event !== g.event)
      beep(
        before > g.stats.size
          ? 100
          : g.won
            ? 58
            : g.breach
              ? 130
              : 830 - g.stage * 135,
      );
    if (g.collapsed || g.won) {
      record = Math.max(record, g.score);
      try {
        localStorage.setItem(key, String(record));
      } catch {}
      screen("end");
    }
  }
  if (mode === "play") {
    updateStats(g.stats, g.level.goal);
    best.textContent = g.score + " pt";
    best.dataset.distance = Math.floor(g.distance) + " m";
    dash.disabled = !g.charged;
    dash.textContent = g.boost
      ? "加速 " + g.boost.toFixed(1) + "秒"
      : g.charged
        ? matchMedia("(pointer:coarse)").matches
          ? "ダッシュ！"
          : "Space で加速"
        : "タコで加速";
    document.body.classList.toggle("boosting", !!g.boost);
    const text =
      "0" + (g.stage + 1) + "　" + g.level.name + "　｜　" + g.objective;
    if (mission.textContent !== text) mission.textContent = text;
    mission.classList.toggle("ready", g.ready);
    mission.classList.toggle("preparing", g.preparing);
  }
  draw(g, mode === "title", now / 1000);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
