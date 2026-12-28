import { aunt, bomb, crow, explosion } from "./market.ts";
import { car, dumpTruck, cat, taiyaki } from "./traffic.ts";
import { recipes } from "./stats.ts";
import { earthY } from "./earth.ts";
import * as T from "three";
import { highway } from "./highway.ts";
import { offset } from "./terrain.ts";
import {
  watermelon,
  mesh,
  texture,
  pickup,
  dumpling,
  octopus,
  coat,
} from "./art.ts";
import { worlds } from "./worlds.ts";
import { rules, catX, rivalMotion, modelScale, type Run } from "./game.ts";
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
const toothpick = mesh(
  scene,
  new T.ConeGeometry(0.065, 3.6, 12),
  new T.MeshPhongMaterial({ color: "#ffdb8b" }),
);
toothpick.rotation.z = 2.55;
const ball = dumpling();
const melonBall = watermelon();
scene.add(melonBall);
const burst = explosion(scene);
const flying = {
  crow: crow(),
  rival: ball.clone(),
  lion: cat(true),
  cat: cat(),
  taiyaki: taiyaki(),
};
scene.add(...Object.values(flying));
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
  melon: [melonBall.clone()],
  aunt: [aunt()],
  crow: [crow()],
  bomb: [bomb()],
  dump: [dumpTruck()],
  lion: [cat(true)],
  car: [car()],
  cat: [cat()],
  taiyaki: [taiyaki()],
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
function badgeMaterial(danger: boolean, repel = false) {
  return new T.SpriteMaterial({
    map: texture(96, 96, (c) => {
      c.fillStyle = repel ? "#2375be" : danger ? "#e93427" : "#00855c";
      c.beginPath();
      c.arc(48, 48, 42, 0, Math.PI * 2);
      c.fill();
      c.strokeStyle = "#fff";
      c.lineWidth = 6;
      c.stroke();
      c.fillStyle = "white";
      c.textAlign = "center";
      c.font = "bold 76px sans-serif";
      c.fillText(repel ? "↑" : danger ? "!" : "+", 48, 74);
    }),
    transparent: true,
    depthWrite: false,
    fog: false,
  });
}
const warning = badgeMaterial(true),
  food = badgeMaterial(false),
  bounce = badgeMaterial(false, true);
const tops = {
  melon: 2.1,
  aunt: 2.9,
  bomb: 2,
  crow: 0.7,
  dump: 2.85,
  lion: 2.15,
  car: 1.9,
  cat: 1.45,
  taiyaki: 1.65,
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
  burst((g.blast?.x ?? 0) * 4.88, g.blast ? (g.time - g.blast.time) / 0.54 : 2);
  const fishWidth = g.stage === 1 || g.stage === 2 ? 0.68 : 1;
  const impact = g.impact;
  const flight = impact ? (g.time - impact.time) / 0.72 : 1;
  for (const model of Object.values(flying)) model.visible = false;
  const launched = flying[impact?.type ?? "rival"];
  launched.visible =
    impact?.outcome === "eject" && flight < 1 && g.stage <= 2 && !g.collapsed;
  if (launched.visible && impact) {
    if (impact.type === "rival") coat(launched, recipes[impact.recipe]);
    const radius =
      impact.type === "lion"
        ? 1.45
        : impact.type === "cat" || impact.type === "crow"
          ? 1
          : modelScale(impact.size, g.stage);
    launched.scale.setScalar(radius);
    if (impact.type === "taiyaki") launched.scale.x *= fishWidth;
    launched.position.set(
      impact.x * 4.88 + impact.side * flight * 14,
      0.8 * radius + flight * (15 - 17 * flight),
      flight * 3,
    );
    launched.rotation.set(-flight * 11, 0, -impact.side * flight * 9);
  }
  ball.rotation.set(
    menu ? -0.14 : -g.spin,
    menu ? 0.13 : 0,
    g.stats.stuck ? 0 : -x * 0.6,
  );
  toothpick.visible = g.stabbed;
  if (g.stabbed) toothpick.position.set(x + 0.44, y + 1.48, 0);
  ball.visible =
    !g.won && !g.collapsed && (!g.shield || Math.floor(t * 9) % 2 === 0);

  melonBall.visible = g.stats.isMelon && !g.collapsed && !g.won;
  if (melonBall.visible) {
    ball.visible = false;
    melonBall.position.copy(ball.position);
    melonBall.rotation.copy(ball.rotation);
    melonBall.scale.copy(ball.scale);
  }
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
    melon: 0,
    aunt: 0,
    crow: 0,
    bomb: 0,
    dump: 0,
    lion: 0,
    car: 0,
    cat: 0,
    taiyaki: 0,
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
        ? rivalMotion(g.distance, drop.z, drop.size!, g.stage)
        : null;
    const vehicle = drop.type === "car" || drop.type === "dump";
    const crossing = drop.type === "cat" || drop.type === "lion";
    const distance =
      motion?.ahead ??
      (drop.z - g.distance) * (vehicle ? 1 - rules.carSpeedRatio : 1);
    const lane = crossing ? catX(drop, distance) : drop.x;
    obj.visible = (!g.onEarth || distance < 39) && Math.abs(lane) < 1.14;
    obj.position.set(
      lane * 4.88 + (g.stage ? 0 : offset(g.distance, distance)),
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
    if (vehicle) {
      for (const wheel of obj.children)
        if (wheel.name === "wheel")
          wheel.rotation.x =
            (-g.distance * rules.carSpeedRatio) / wheel.position.y;
    }
    if (crossing) {
      obj.rotation.y = (drop.direction ?? 1) < 0 ? Math.PI : 0;
      obj.position.y = 0.12 * Math.abs(Math.sin(g.time * 13));
      for (const leg of obj.children)
        if (leg.name === "leg")
          leg.rotation.z =
            Math.sign(leg.position.x * leg.position.z) *
            0.62 *
            Math.sin(g.time * 15);
    }
    if (drop.type === "bomb")
      obj
        .getObjectByName("spark")!
        .scale.setScalar(0.14 + 0.06 * Math.sin(g.time * 32));
    if (drop.type === "crow") {
      const dive = Math.min(1, distance / 27);
      obj.position.y = 0.82 + 3.8 * dive * dive;
      obj.rotation.x = 0.58 * Math.sin(dive * Math.PI);
      for (const wing of obj.children)
        if (wing.name === "wing")
          wing.rotation.z =
            Math.sign(wing.position.x) * 0.75 * Math.sin(g.time * 19);
    }
    if (drop.type === "aunt") {
      obj.rotation.y = 0.38 * Math.sign(g.x - drop.x);
      obj.position.y = 0.075 * Math.abs(Math.sin(g.time * 10));
      for (const leg of obj.children)
        if (leg.name === "leg")
          leg.rotation.x =
            Math.sin(g.time * 10) * Math.sign(leg.position.x) * 0.43;
    }
    // Shrink and tip the target into the rolling ball at close range.
    const pull =
      g.stage &&
      (drop.type === g.level.target || drop.type === g.level.previous.target) &&
      !hazard &&
      Math.abs(drop.x - g.x) < (g.preparing ? 0.32 : 0.42 + 0.1 * g.progress)
        ? Math.max(0, 1 - (drop.z - g.distance) / 4)
        : 0;
    const rival = drop.type === "rival";
    const sized = rival || drop.type === "taiyaki";
    const factor = sized
      ? modelScale(drop.size!, g.stage)
      : drop.type === "lion"
        ? 1.45
        : g.stage && drop.type === g.level.previous.target
          ? 0.68
          : 1;
    if (drop.type === "melon") {
      obj.position.y = 0.8;
      obj.rotation.y = 0.16 * Math.sin(g.time * 2);
    }
    if (drop.type === "taiyaki") obj.position.y = 0.88 * factor;
    if (rival) {
      obj.position.y = 0.8 * factor;
      coat(obj, recipes[drop.recipe ?? "plain"]);
    }
    obj.scale.setScalar(factor * (1 - 0.72 * pull));
    if (drop.type === "taiyaki") obj.scale.x *= fishWidth;
    if (!badges[i]) {
      badges[i] = new T.Sprite();
      scene.add(badges[i]);
    }
    const badge = badges[i];
    badge.visible =
      (!!g.stage || drop.type !== "flour") &&
      obj.visible &&
      pull === 0 &&
      distance < 38;
    badge.material = sized
      ? rivalBadge(drop.size!, g.compareRival(drop.size!))
      : hazard
        ? warning
        : drop.type === "lion" ||
            (drop.type === "crow" && g.stats.size < rules.crow.unlock)
          ? bounce
          : food;
    badge.position.copy(obj.position);
    badge.position.y += hazard
      ? tops[drop.type] * 0.58
      : tops[drop.type] * factor + 0.67;
    if (sized)
      badge.position.y = 1.6 * factor + Math.max(0.74, distance * 0.033);
    else if (drop.type === "melon") badge.position.y = 2.4;
    else if (drop.type === "rock" || drop.type === "cone")
      badge.position.y = 2.25;
    else if (vehicle || crossing) badge.position.y = tops[drop.type] + 0.8;
    else if (
      drop.type === "aunt" ||
      drop.type === "crow" ||
      drop.type === "bomb"
    )
      badge.position.y = obj.position.y + tops[drop.type] + 0.68;
    else if (hazard) badge.position.z += 1.65;
    badge.scale.setScalar(Math.max(1.18, distance * 0.062));
    if (sized) badge.scale.x *= 2;
    obj.rotation.z = pull * 1.4;
    obj.position.x = T.MathUtils.lerp(obj.position.x, x, pull);
    obj.position.y += pull * 0.72;
    const s = (shadows[i] ??= shadow());
    s.visible = !g.inSpace && obj.visible;
    s.position.copy(obj.position);
    s.position.y = (g.onEarth ? obj.position.y : 0) + 0.04;
    s.rotation.x = g.onEarth ? -Math.asin(Math.min(1, distance / 88)) : 0;
    s.scale.setScalar(
      sized ? factor : drop.type === "car" || g.stage ? 1.65 : 0.75,
    );
  });
  for (const type of [
    "melon",
    "aunt",
    "crow",
    "bomb",
    "lion",
    "dump",
    "cat",
    "car",
    "taiyaki",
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
