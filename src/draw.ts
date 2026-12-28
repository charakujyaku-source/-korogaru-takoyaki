import { recipes } from "./stats.ts";
import { earthY } from "./earth.ts";
import * as T from "three";
import { highway } from "./highway.ts";
import { offset } from "./terrain.ts";
import { mesh, texture, pickup, dumpling, octopus, coat } from "./art.ts";
import { worlds } from "./worlds.ts";
import { rules, rivalMotion, highwayScale, type Run } from "./game.ts";
const canvas = document.querySelector("canvas")!;
const context = canvas.getContext("webgl2", { alpha: true, antialias: false });
if (!context) {
  document.querySelector("footer")!.textContent =
    "3D表示には WebGL 2 が必要です。";
  throw new Error("WebGL 2 required");
}
const renderer = new T.WebGLRenderer({ canvas, context, alpha: true });
const scene = new T.Scene(),
  camera = new T.PerspectiveCamera(54, 1, 0.1, 108);
scene.fog = new T.FogExp2("#ffeed9", 0.018);
const sun = new T.DirectionalLight("#ffe0b2", 2.5);
sun.position.set(-7, 10, 4);
scene.add(sun, new T.HemisphereLight("#fffcff", "#c4b1ac", 1.72));
const updateHighway = highway(scene);
const tokens = [octopus()];
const aura = mesh(
  scene,
  new T.SphereGeometry(1, 32, 20),
  new T.MeshBasicMaterial({
    color: "#ffbf29",
    transparent: true,
    opacity: 0.44,
    side: T.BackSide,
    depthWrite: false,
    blending: T.AdditiveBlending,
  }),
);
const ring = mesh(
  scene,
  new T.TorusGeometry(1, 0.043, 8, 48),
  new T.MeshBasicMaterial({ color: "#fff69d" }),
);
const ball = dumpling();
const launched = ball.clone();
scene.add(launched);
scene.add(ball);
const shade = new T.MeshBasicMaterial({
  map: texture(128, 128, (c) => {
    const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, "#1e1224ee");
    g.addColorStop(0.54, "#170f2299");
    g.addColorStop(1, "#0f102000");
    c.fillStyle = g;
    c.fillRect(0, 0, 128, 128);
  }),
  transparent: true,
  depthWrite: false,
});
const shadowGeo = new T.PlaneGeometry(2.6, 2.1).rotateX(-Math.PI / 2);
function shadow() {
  return mesh(scene, shadowGeo, shade);
}
const contact = shadow();
const updateWorld = worlds(scene);
const pool = {
  rock: [pickup("rock")],
  rival: [dumpling()],
  cone: [pickup("cone")],
  flour: [pickup("flour")],
  stall: [pickup("stall")],
  house: [pickup("house")],
  tower: [pickup("tower")],
  mountain: [pickup("mountain")],
  planet: [pickup("planet")],
};
const shadows: T.Mesh[] = [];
const badges: T.Sprite[] = [];
function badgeMaterial(danger: boolean) {
  return new T.SpriteMaterial({
    map: texture(96, 96, (c) => {
      c.fillStyle = danger ? "#e93427" : "#00855c";
      c.beginPath();
      c.arc(48, 48, 42, 0, Math.PI * 2);
      c.fill();
      c.strokeStyle = "#fff";
      c.lineWidth = 6;
      c.stroke();
      c.fillStyle = "white";
      c.textAlign = "center";
      c.font = "bold 76px sans-serif";
      c.fillText(danger ? "!" : "+", 48, 74);
    }),
    transparent: true,
    depthWrite: false,
    fog: false,
  });
}
const warning = badgeMaterial(true),
  food = badgeMaterial(false);
const tops = {
  rock: 1.4,
  rival: 1.6,
  cone: 1.7,
  flour: 1.9,
  stall: 2.55,
  house: 3.3,
  tower: 5.6,
  mountain: 3.2,
  planet: 2.7,
};
const rivalLabels = new Map<string, T.SpriteMaterial>();
function rivalBadge(size: number, result: number) {
  const key = size + ":" + result;
  if (!rivalLabels.has(key))
    rivalLabels.set(
      key,
      new T.SpriteMaterial({
        map: texture(192, 96, (c) => {
          c.fillStyle =
            result > 0 ? "#00865e" : result < 0 ? "#c12c24" : "#465878";
          c.beginPath();
          c.roundRect(4, 10, 184, 76, 36);
          c.fill();
          c.lineWidth = 5;
          c.strokeStyle = "#fff";
          c.stroke();
          c.fillStyle = "#fff";
          c.textAlign = "center";
          c.font = "bold 48px sans-serif";
          c.fillText(size + "倍", 96, 65);
        }),
        transparent: true,
        depthWrite: false,
      }),
    );
  return rivalLabels.get(key)!;
}
let menuRendered = false;
function resize() {
  menuRendered = false;
  const w = canvas.clientWidth,
    h = canvas.clientHeight;
  renderer.setPixelRatio(
    Math.min(1.65, devicePixelRatio, Math.sqrt(2100000 / (w * h))),
  );
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.fov = 54;
  camera.updateProjectionMatrix();
}
resize();
addEventListener("resize", resize);
export function draw(g: Run, menu: boolean, t: number) {
  if (menu && menuRendered) return;
  menuRendered = menu;
  const x =
      g.x * 4.88 +
      (g.breach ? Math.sign(g.x) * (1 - g.breach / rules.breachTime) * 2 : 0),
    y = g.onEarth ? earthY(x, 0) + 0.07 : 0;
  updateHighway(!g.stage, g.distance);
  updateWorld(g, t, x, y);
  const scale = menu ? 1 : g.scale;
  coat(ball, g.stats.fractions);
  const portrait = Math.max(1, 1.21 / camera.aspect);
  const surge = Math.min(1, g.boost * 4, (rules.boostSeconds - g.boost) * 4);
  const fov = 54 + surge * 9;
  if (camera.fov !== fov) {
    camera.fov = fov;
    camera.updateProjectionMatrix();
  }
  const back = menu
    ? Math.max(5.6, 2.2 / camera.aspect)
    : (10.4 + (scale - 1) * 5) * Math.sqrt(portrait);
  const pitch = menu ? 0.14 : g.onEarth || g.inSpace ? 0.26 : 0.085;
  const framing = menu ? 0.118 : camera.aspect < 0.8 ? 0.135 : 0.215;
  const elevation = Math.tan(Math.atan(framing) + pitch) * back;
  camera.position.set(
    menu ? 0 : x * Math.max(0.67, 1 - camera.aspect * 0.39),
    y + 0.8 * scale + elevation,
    back,
  );
  camera.rotation.x = -pitch;
  if (g.won) {
    camera.position.set(0, 0, Math.max(9, 8.6 / camera.aspect));
    camera.rotation.x = 0;
  }
  ball.scale.setScalar(scale);
  contact.scale.setScalar(scale);
  contact.visible = !g.inSpace && !g.collapsed;
  const lift = g.airborne;
  ball.position.set(x, y + 0.8 * scale + 1.6 * lift, lift * 1.25);
  const impact = g.impact;
  const flight = impact ? (g.time - impact.time) / 0.72 : 1;
  launched.visible =
    impact?.outcome === "eject" && flight < 1 && !g.stage && !g.collapsed;
  if (launched.visible && impact) {
    coat(launched, recipes[impact.recipe]);
    const radius = highwayScale(impact.size);
    launched.scale.setScalar(radius);
    launched.position.set(
      impact.x * 4.88 + impact.side * flight * 14,
      0.8 * radius + flight * (15 - 17 * flight),
      flight * 3,
    );
    launched.rotation.set(-flight * 11, 0, -impact.side * flight * 9);
  }
  ball.rotation.set(menu ? -0.14 : -g.spin, menu ? 0.13 : 0, -x * 0.6);
  ball.visible =
    !g.won && !g.collapsed && (!g.shield || Math.floor(t * 9) % 2 === 0);

  contact.position.set(x + 0.07, y + 0.035, 0);

  aura.visible = ring.visible = !!g.boost && !g.won && !g.collapsed;
  aura.position.copy(ball.position);
  aura.scale.setScalar(scale * (1 + 0.04 * Math.sin(g.time * 20)));
  ring.position.copy(ball.position);
  ring.scale.copy(aura.scale);
  ring.rotation.set(0.6, g.time * 6, 0);
  g.tokens.forEach((token, i) => {
    const model = (tokens[i] ??= tokens[0].clone());
    if (!model.parent) scene.add(model);
    const ahead = token.z - g.distance;
    const tx = token.x * 4.88 + (g.stage ? 0 : offset(g.distance, ahead));
    model.visible = !g.onEarth || ahead < 39;
    model.position.set(
      tx,
      (g.onEarth ? earthY(tx, ahead) : 0) +
        1.1 +
        0.15 * Math.sin(g.time * 5 + i),
      -ahead,
    );
    model.rotation.y = 0.35 * Math.sin(g.time * 3 + i);
  });
  for (let i = g.tokens.length; i < tokens.length; i++)
    tokens[i].visible = false;
  const count = {
    flour: 0,
    cone: 0,
    rock: 0,
    rival: 0,
    stall: 0,
    house: 0,
    tower: 0,
    mountain: 0,
    planet: 0,
  };
  g.drops.forEach((drop, i) => {
    const arr = pool[drop.type],
      j = count[drop.type]++;
    if (!arr[j]) arr.push(drop.type === "rival" ? dumpling() : arr[0].clone());
    const obj = arr[j];
    if (!obj.parent) scene.add(obj);
    const hazard = g.isHazard(drop.type, drop.size);
    const motion =
      drop.type === "rival"
        ? rivalMotion(g.distance, drop.z, drop.size!)
        : null;
    const distance = motion?.ahead ?? drop.z - g.distance;
    obj.visible = !g.onEarth || distance < 39;
    obj.position.set(
      drop.x * 4.88 + (g.stage ? 0 : offset(g.distance, distance)),
      g.onEarth ? earthY(drop.x * 4.88, distance) + 0.07 : 0,
      -distance,
    );
    obj.rotation.set(
      motion?.rotation ?? 0,
      drop.type === "flour"
        ? 0.22 * Math.sin(g.time * 3)
        : drop.type === "planet"
          ? g.time * 0.34
          : 0,
      0,
    );
    // Shrink and tip the target into the rolling ball at close range.
    const pull =
      g.stage &&
      !hazard &&
      Math.abs(drop.x - g.x) < (g.preparing ? 0.32 : 0.42 + 0.1 * g.progress)
        ? Math.max(0, 1 - (drop.z - g.distance) / 4)
        : 0;
    const rival = drop.type === "rival";
    const factor = rival
      ? highwayScale(drop.size!)
      : g.preparing && !hazard
        ? 0.68
        : 1;
    if (rival) {
      obj.position.y = 0.8 * factor;
      coat(obj, recipes[drop.recipe ?? "plain"]);
    }
    obj.scale.setScalar(factor * (1 - 0.72 * pull));
    if (!badges[i]) {
      badges[i] = new T.Sprite();
      scene.add(badges[i]);
    }
    const badge = badges[i];
    badge.visible =
      (!!g.stage || rival || drop.type === "rock" || drop.type === "cone") &&
      obj.visible &&
      pull === 0 &&
      distance < 38;
    badge.material = rival
      ? rivalBadge(drop.size!, g.compareRival(drop.size!))
      : hazard
        ? warning
        : food;
    badge.position.copy(obj.position);
    badge.position.y += hazard
      ? tops[drop.type] * 0.58
      : tops[drop.type] * factor + 0.67;
    if (rival)
      badge.position.y = 1.6 * factor + Math.max(0.74, distance * 0.033);
    else if (drop.type === "rock" || drop.type === "cone")
      badge.position.y = 2.25;
    else if (hazard) badge.position.z += 1.65;
    badge.scale.setScalar(Math.max(1.18, distance * 0.062));
    if (rival) badge.scale.x *= 2;
    obj.rotation.z = pull * 1.4;
    obj.position.x = T.MathUtils.lerp(obj.position.x, x, pull);
    obj.position.y += pull * 0.72;
    const s = (shadows[i] ??= shadow());
    s.visible = !g.inSpace && obj.visible;
    s.position.copy(obj.position);
    s.position.y = (g.onEarth ? obj.position.y : 0) + 0.04;
    s.rotation.x = g.onEarth ? -Math.asin(Math.min(1, distance / 88)) : 0;
    s.scale.setScalar(rival ? factor : g.stage ? 1.65 : 0.75);
  });
  for (const type of [
    "flour",
    "cone",
    "rock",
    "rival",
    "stall",
    "house",
    "tower",
    "mountain",
    "planet",
  ] as const)
    for (let j = count[type]; j < pool[type].length; j++)
      pool[type][j].visible = false;
  for (let j = g.drops.length; j < badges.length; j++)
    badges[j].visible = false;
  for (let j = g.drops.length; j < shadows.length; j++)
    shadows[j].visible = false;
  renderer.render(scene, camera);
}
