import * as T from "three";
import { mat, mesh } from "./art.ts";

export function car() {
  const g = new T.Group(),
    paint = mat("#1682cf", 80),
    glass = mat("#162f46", 90),
    tire = mat("#222233"),
    silver = mat("#bbc8d2");
  const box = (
    m: T.Material,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
  ) => mesh(g, new T.BoxGeometry(w, h, d), m, x, y, z);
  box(paint, 0, 0.68, 0, 2.14, 0.74, 3.94);
  box(glass, 0, 1.39, 0.17, 1.88, 0.72, 2.48);
  box(paint, 0, 1.78, 0.17, 1.96, 0.14, 2.51);
  box(silver, 0, 0.47, 2, 2.16, 0.18, 0.13);
  box(mat("#fff7c5"), 0, 0.78, 1.99, 0.66, 0.29, 0.07);
  const rear = new T.MeshBasicMaterial({ color: "#ff2424" });
  for (const side of [-1, 1]) {
    box(rear, side * 0.78, 0.88, 2, 0.48, 0.25, 0.11);
    box(paint, side * 1.12, 1.26, -0.77, 0.31, 0.17, 0.2);
    for (const z of [-1.03, 0.05, 1.38])
      box(paint, side * 0.94, 1.39, z, 0.08, 0.72, 0.11);
    for (const z of [-1.22, 1.27]) {
      const wheel = new T.Group();
      g.add(wheel);
      wheel.name = "wheel";
      wheel.position.set(side * 1.02, 0.39, z);
      mesh(
        wheel,
        new T.CylinderGeometry(0.39, 0.39, 0.24, 16),
        tire,
      ).rotation.z = Math.PI / 2;
      mesh(
        wheel,
        new T.CylinderGeometry(0.225, 0.225, 0.26, 12),
        silver,
      ).rotation.z = Math.PI / 2;
      mesh(wheel, new T.BoxGeometry(0.28, 0.08, 0.38), glass);
    }
  }
  return g;
}
export function cat() {
  const g = new T.Group(),
    fur = mat("#ef8a27"),
    white = mat("#fff5d8"),
    dark = mat("#48241b");
  const sphere = new T.SphereGeometry(1, 12, 10);
  function oval(
    m: T.Material,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
  ) {
    const part = mesh(g, sphere, m, x, y, z);
    part.scale.set(w, h, d);
    return part;
  }
  oval(fur, 0, 0.54, 0, 0.61, 0.32, 0.29);
  oval(white, 0.45, 0.61, 0, 0.22, 0.29, 0.28);
  oval(fur, 0.5, 0.94, 0, 0.38, 0.34, 0.36);
  for (const s of [-1, 1]) {
    mesh(
      g,
      new T.ConeGeometry(0.165, 0.4, 4),
      fur,
      0.51,
      1.22,
      s * 0.21,
    ).rotation.x = s * 0.22;
    oval(dark, 0.77, 0.98, s * 0.21, 0.045, 0.07, 0.045);
    oval(white, 0.801, 0.84, s * 0.08, 0.09, 0.09, 0.1);
    for (const x of [-0.34, 0.34]) {
      const leg = oval(
        s === 1 ? fur : white,
        x,
        0.27,
        0.16 * s,
        0.105,
        0.28,
        0.1,
      );
      leg.name = "leg";
    }
  }
  oval(dark, 0.89, 0.89, 0, 0.036, 0.031, 0.04);
  const tail = new T.CatmullRomCurve3([
    new T.Vector3(-0.48, 0.52, 0),
    new T.Vector3(-0.85, 0.87, 0),
    new T.Vector3(-0.88, 1.21, 0),
    new T.Vector3(-1.07, 1.34, 0),
  ]);
  mesh(g, new T.TubeGeometry(tail, 12, 0.085, 7), fur);
  for (const x of [-0.28, -0.06, 0.16])
    oval(dark, x, 0.72, 0, 0.055, 0.135, 0.255);
  return g;
}
export function taiyaki() {
  const g = new T.Group(),
    baked = mat("#e78a22", 14),
    edge = mat("#ffbf51"),
    toast = mat("#85390f");
  const outline = new T.Shape();
  outline.moveTo(-1.2, 0.05);
  outline.quadraticCurveTo(-0.86, 0.76, -0.15, 0.66);
  outline.lineTo(0.35, 0.84);
  outline.lineTo(0.45, 0.53);
  outline.lineTo(0.84, 0.23);
  outline.lineTo(1.42, 0.66);
  outline.lineTo(1.28, 0);
  outline.lineTo(1.42, -0.65);
  outline.lineTo(0.8, -0.2);
  outline.quadraticCurveTo(-0.55, -1.15, -1.2, 0.05);
  mesh(
    g,
    new T.ExtrudeGeometry(outline, {
      depth: 0.28,
      bevelSize: 0.06,
      bevelThickness: 0.07,
      bevelSegments: 3,
    }),
    baked,
    0,
    0,
    -0.14,
  );
  mesh(g, new T.TorusGeometry(0.152, 0.038, 8, 20), edge, -0.71, 0.18, 0.226);
  mesh(g, new T.CircleGeometry(0.096, 16), toast, -0.71, 0.18, 0.234);
  for (let row = -1; row <= 1; row++)
    for (let col = 0; col < 4; col++) {
      const x = -0.24 + col * 0.26 + Math.abs(row) * 0.1;
      if (row && col === 3) continue;
      mesh(
        g,
        new T.TorusGeometry(0.134, 0.031, 6, 12, Math.PI),
        edge,
        x,
        row * 0.264 + 0.06,
        0.216,
      ).rotation.z = Math.PI / 2;
    }
  mesh(
    g,
    new T.TorusGeometry(0.49, 0.032, 6, 16, 1.66),
    toast,
    -0.83,
    0.03,
    0.218,
  ).rotation.z = -0.88;
  mesh(g, new T.BoxGeometry(0.25, 0.043, 0.06), toast, -1.059, -0.054, 0.214);
  return g;
}
