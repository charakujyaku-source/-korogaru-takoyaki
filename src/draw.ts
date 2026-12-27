import * as T from "three";
import { city } from "./city.ts";
import { height, grade, period } from "./terrain.ts";
import { mesh, texture, pickup, dumpling } from "./art.ts";
import type { Run } from "./game.ts";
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
const street = city(),
  next = street.clone(),
  ball = dumpling();
scene.add(street, next, ball);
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
const aura = mesh(
  scene,
  new T.SphereGeometry(1, 32, 16),
  new T.MeshBasicMaterial({
    color: 0xffad16,
    transparent: true,
    opacity: 0.29,
    blending: T.AdditiveBlending,
  }),
);
const pool = {
  cone: [pickup("cone")],
  star: [pickup("star")],
  heart: [pickup("heart")],
};
const shadows: T.Mesh[] = [];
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
  const d = g.distance % period,
    x = g.x * 4.88,
    y = height(d),
    angle = Math.atan(grade(d));
  // Recycle the city outside the visible distance, keeping geometry near the origin.
  street.position.z = d;
  next.position.z = d < 18 ? d + period : d - period;
  const portrait = Math.max(1, 1.21 / camera.aspect);
  const back = menu
    ? Math.max(5.6, 2.2 / camera.aspect)
    : 6.8 * Math.sqrt(portrait);
  const pitch = menu ? 0.14 : 0.32;
  const offset = menu ? 0.118 : 0.19;
  const elevation = Math.tan(Math.atan(offset) + pitch - angle * 0.68) * back;
  camera.position.set(
    menu ? 0 : x * Math.max(0.44, 1 - camera.aspect * 0.79),
    y + 0.8 + elevation,
    back,
  );
  camera.rotation.x = angle * 0.68 - pitch;
  ball.position.set(x, y + 0.8 / Math.cos(angle), 0);
  ball.rotation.set(
    menu ? -0.14 : -g.distance / 0.81,
    menu ? 0.13 : 0,
    -x * 0.6,
  );
  ball.visible = !g.shield || Math.floor(t * 9) % 2 === 0;
  aura.visible = !!g.boost;
  aura.position.copy(ball.position);
  contact.position.set(x + 0.07, y + 0.035, 0);
  contact.rotation.x = angle;
  const count = { star: 0, cone: 0, heart: 0 };
  g.drops.forEach((drop, i) => {
    const arr = pool[drop.type],
      j = count[drop.type]++;
    if (!arr[j]) arr.push(arr[0].clone());
    const obj = arr[j];
    if (!obj.parent) scene.add(obj);
    obj.visible = true;
    obj.position.set(drop.x * 4.88, height(drop.z), g.distance - drop.z);
    obj.rotation.set(
      drop.type === "cone" ? Math.atan(grade(drop.z)) : 0,
      drop.type === "cone" ? 0 : 0.56 * Math.sin(t * 3),
      0,
    );
    const s = (shadows[i] ??= shadow());
    s.visible = true;
    s.position.copy(obj.position);
    s.position.y += 0.04;
    s.rotation.x = Math.atan(grade(drop.z));
    s.scale.setScalar(0.75);
  });
  for (const type of ["star", "cone", "heart"] as const)
    for (let j = count[type]; j < pool[type].length; j++)
      pool[type][j].visible = false;
  for (let j = g.drops.length; j < shadows.length; j++)
    shadows[j].visible = false;
  renderer.render(scene, camera);
}
