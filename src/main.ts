import { updateStats } from "./hud.ts";
import "./style.css";
import { Run, rules } from "./game.ts";
import { draw } from "./draw.ts";
const el = (s: string) => document.querySelector<HTMLElement>(s)!;
const start = el("#start"),
  power = document.querySelector<HTMLButtonElement>("#power")!,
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
  const playing = mode === "play";
  el("section").hidden = el("footer").hidden = playing;
  pause.hidden = power.hidden = !playing;
  el("#stats").hidden = !playing;
  best.textContent = "★ BEST  " + record + " pt";
  if (mode === "pause" || mode === "end") {
    el("h1").textContent = mode === "pause" ? "ひと休み" : "走行終了";
    el("#score").textContent =
      Math.floor(g.distance) + " m　★ " + g.stars + "　" + g.score + " pt";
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
pause.onclick = () => screen("pause");
power.onclick = () => g.activate();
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
  else if (mode === "play" && ["Space", "KeyB"].includes(e.code)) g.activate();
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
  el("p").textContent = "画面の左右を長押しで移動　/　★を集めて加速";
let last = performance.now(),
  acc = 0;
function frame(now: number) {
  acc += Math.min(0.2, (now - last) / 1000);
  last = now;
  while (acc >= rules.step) {
    acc -= rules.step;
    if (mode !== "play") continue;
    const hp = g.hp,
      stars = g.stars;
    g.tick(
      touch ||
        Number(keys.has("KeyD") || keys.has("ArrowRight")) -
          Number(keys.has("KeyA") || keys.has("ArrowLeft")),
    );
    if (hp !== g.hp || stars !== g.stars) beep(hp > g.hp ? 100 : 830);
    if (!g.hp) {
      record = Math.max(record, g.score);
      try {
        localStorage.setItem(key, String(record));
      } catch {}
      screen("end");
    }
  }
  if (mode === "play") {
    updateStats(g.stats);
    best.textContent =
      "♥".repeat(g.hp) +
      "　" +
      Math.floor(g.distance) +
      " m　" +
      g.score +
      " pt";
    power.disabled = g.power < rules.charge || !!g.boost;
    power.textContent = g.boost
      ? "無敵！ " + Math.ceil(g.boost)
      : power.disabled
        ? "★ " + g.power + " / " + rules.charge
        : "★ 加速！";
  }
  draw(g, mode === "title", now / 1000);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
