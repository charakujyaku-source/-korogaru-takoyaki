import * as T from "three";
import { mat, mesh } from "./art.ts";
const sphere = new T.SphereGeometry(1, 16, 12);
function oval(
  parent: T.Object3D,
  m: T.Material,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
) {
  const o = mesh(parent, sphere, m, x, y, z);
  o.scale.set(w, h, d);
  return o;
}
export function bomb() {
  const g = new T.Group(),
    iron = mat("#202035", 65),
    gold = mat("#ff9e1f");
  oval(g, iron, 0, 0.75, 0, 0.76, 0.76, 0.76);
  mesh(g, new T.CylinderGeometry(0.24, 0.25, 0.23, 12), gold, 0, 1.5);
  const path = new T.CatmullRomCurve3([
    new T.Vector3(0, 1.59, 0),
    new T.Vector3(0.09, 1.93, 0),
    new T.Vector3(0.43, 2, 0.04),
  ]);
  mesh(g, new T.TubeGeometry(path, 10, 0.047, 6), mat("#533627"));
  const spark = oval(
    g,
    new T.MeshBasicMaterial({ color: "#ffda27" }),
    0.43,
    2,
    0.04,
    0.13,
    0.13,
    0.13,
  );
  spark.name = "spark";
  const danger = mat("#ff4526");
  for (const side of [-1, 1])
    mesh(
      g,
      new T.BoxGeometry(0.12, 0.81, 0.08),
      danger,
      0,
      0.75,
      0.74,
    ).rotation.z = side * 0.78;
  return g;
}
export function crow() {
  const g = new T.Group(),
    black = mat("#151425"),
    indigo = mat("#363050");
  oval(g, indigo, 0, 0, 0, 0.35, 0.35, 0.65);
  oval(g, black, 0, 0.28, 0.44, 0.36, 0.34, 0.36);
  mesh(g, new T.ConeGeometry(0.155, 0.52, 6), black, 0, 0.23, 0.96).rotation.x =
    Math.PI / 2;
  for (const side of [-1, 1]) {
    oval(g, mat("#ffcb4b"), side * 0.215, 0.34, 0.701, 0.058, 0.058, 0.048);
    const wing = new T.Group();
    g.add(wing);
    wing.name = "wing";
    wing.position.set(side * 0.2, 0.1, 0);
    oval(wing, indigo, side * 0.5, 0, 0, 0.58, 0.09, 0.39);
    for (let i = 0; i < 4; i++)
      oval(
        wing,
        black,
        side * (1 - 0.09 * i),
        0,
        0.28 - i * 0.18,
        0.5,
        0.067,
        0.104,
      ).rotation.y = side * i * 0.12;
    oval(g, black, side * 0.12, 0, -0.65, 0.15, 0.07, 0.52);
  }
  return g;
}
export function aunt() {
  const g = new T.Group();
  const hair = mat("#641967"),
    skin = mat("#ffba87"),
    jacket = mat("#ffae27"),
    pants = mat("#51254a"),
    dark = mat("#321528"),
    gold = mat("#ffe37b");
  oval(g, jacket, 0, 1.18, 0, 0.56, 0.68, 0.4);
  for (let i = 0; i < 14; i++) {
    const x = ((i % 4) - 1.5) * 0.21,
      y = 0.87 + Math.floor(i / 4) * 0.21;
    oval(
      g,
      i % 3 === 0 ? pants : dark,
      x,
      y,
      0.4 * Math.sqrt(1 - (x / 0.56) ** 2 - ((y - 1.18) / 0.68) ** 2),
      0.064,
      0.045,
      0.033,
    );
  }
  oval(g, skin, 0, 2, 0, 0.46, 0.48, 0.44);
  for (let i = 0; i < 11; i++) {
    const a = i * 0.4 - 0.42;
    oval(
      g,
      hair,
      0.44 * Math.cos(a),
      2.14 + 0.39 * Math.sin(a),
      -0.035,
      0.21,
      0.22,
      0.26,
    );
  }
  for (const side of [-1, 1]) {
    const x = side * 0.204;
    oval(g, pants, x, 0.42, 0, 0.18, 0.42, 0.17).name = "leg";
    oval(g, dark, x, 0.115, 0.07, 0.19, 0.12, 0.25);
    oval(g, jacket, side * 0.56, 1.32, 0, 0.19, 0.35, 0.21).rotation.z =
      side * 0.42;
    oval(g, skin, side * 0.66, 1.13, 0.22, 0.16, 0.17, 0.18);
    oval(g, gold, side * 0.483, 1.85, 0.16, 0.064, 0.094, 0.064);
    mesh(g, new T.TorusGeometry(0.16, 0.032, 6, 18), dark, x, 2.06, 0.418);
    oval(g, dark, x, 2.06, 0.433, 0.041, 0.063, 0.033);
  }
  mesh(g, new T.BoxGeometry(0.09, 0.04, 0.04), dark, 0, 2.06, 0.43);
  oval(g, mat("#c22137"), 0, 1.83, 0.414, 0.116, 0.041, 0.03);
  mesh(
    g,
    new T.ConeGeometry(0.05, 2.4, 10),
    mat("#ffe1a3"),
    0.83,
    1.85,
    0.34,
  ).rotation.z = -0.23;
  return g;
}
export function explosion(scene: T.Scene) {
  const sparks = new T.InstancedMesh(
    new T.IcosahedronGeometry(1, 0),
    new T.MeshBasicMaterial(),
    32,
  );
  scene.add(sparks);
  sparks.frustumCulled = false;
  const dummy = new T.Object3D();
  for (let i = 0; i < 32; i++)
    sparks.setColorAt(
      i,
      new T.Color(["#ff421a", "#ffaf22", "#fffba1", "#4c3442"][i % 4]),
    );
  return (x: number, u: number) => {
    sparks.visible = u >= 0 && u < 1;
    if (!sparks.visible) return;
    for (let i = 0; i < 32; i++) {
      const a = i * 2.4,
        r = (0.7 + u * 3) * (1 + (i % 3) * 0.26);
      dummy.position.set(
        x + r * Math.cos(a),
        0.8 + u * (2 + (i % 6)) - u * u * 3,
        -1 + r * Math.sin(a),
      );
      dummy.scale.setScalar((1 - u) * (0.3 + (i % 4) * 0.18));
      dummy.updateMatrix();
      sparks.setMatrixAt(i, dummy.matrix);
    }
    sparks.instanceMatrix.needsUpdate = true;
  };
}
