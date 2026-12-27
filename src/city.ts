import * as T from "three";
import { texture, mesh } from "./art.ts";
import { height, period, grade } from "./terrain.ts";
export function city() {
  const town = new T.Group();
  const road = texture(1024, 1024, (c) => {
    c.fillStyle = "#525566";
    c.fillRect(0, 0, 1024, 1024);
    for (let i = 0; i < 145000; i++) {
      c.fillStyle = i % 2 ? "#01021e33" : "#ffeacd33";
      c.fillRect(Math.random() * 1024, Math.random() * 1024, 2, 2);
    }
    c.fillStyle = "#fff9e5";
    for (const x of [43, 970]) c.fillRect(x, 0, 11, 1024);
    for (const x of [349, 663])
      for (const y of [0, 512]) c.fillRect(x, y, 12, 210);
    const edge = c.createLinearGradient(0, 0, 1024, 0);
    edge.addColorStop(0, "#14143299");
    edge.addColorStop(0.22, "#15123200");
    edge.addColorStop(0.85, "#14143200");
    edge.addColorStop(1, "#14143299");
    c.fillStyle = edge;
    c.fillRect(0, 0, 1024, 1024);
    for (let i = 0; i < 46; i++) {
      const x = 1005 - Math.random() * 155,
        y = 710 + Math.random() * 230;
      c.fillStyle = "#14163610";
      c.beginPath();
      c.ellipse(x, y, 65, 47, 0.45, 0, 7);
      c.fill();
    }
    c.fillStyle = "#16153a39";
    c.beginPath();
    c.moveTo(1024, 363);
    c.lineTo(698, 303);
    c.lineTo(697, 295);
    c.lineTo(1024, 350);
    c.fill();
    c.fillRect(693, 287, 44, 19);
  });
  road.wrapT = T.RepeatWrapping;
  road.repeat.y = period / 12;
  function strip(x: number, width: number, y: number, material: T.Material) {
    const geo = new T.PlaneGeometry(width, period, 1, period * 2);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++)
      pos.setY(i, height(period / 2 - pos.getZ(i)) + y);
    geo.computeVertexNormals();
    mesh(town, geo, material, x, 0, -period / 2);
  }
  strip(0, 11, 0, new T.MeshLambertMaterial({ map: road }));
  const blocks: T.Matrix4[] = [],
    colors: T.Color[] = [];
  function box(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    color: string,
    angle = 0,
  ) {
    const m = new T.Matrix4().makeRotationX(angle);
    m.scale(new T.Vector3(w, h, d));
    m.setPosition(x, y, z);
    blocks.push(m);
    colors.push(new T.Color(color));
  }
  const names = [
    "珈琲",
    "青空堂",
    "らーめん",
    "花屋",
    "ホテル",
    "食堂",
    "音楽",
    "市場",
  ];
  const palette = [
    "#b43724",
    "#123253",
    "#fc6336",
    "#077e71",
    "#bc324a",
    "#284874",
    "#63408b",
    "#d34715",
  ];
  const signs = names.map(
    (name, i) =>
      new T.MeshBasicMaterial({
        map: texture(128, 512, (c) => {
          c.fillStyle = palette[i];
          c.fillRect(0, 0, 128, 512);
          c.strokeStyle = "#ffe1a1";
          c.lineWidth = 5;
          c.strokeRect(6, 6, 116, 500);
          c.fillStyle = "#fff9db";
          c.textAlign = "center";
          c.font = "900 91px sans-serif";
          Array.from(name).forEach((v, j) =>
            c.fillText(v, 64, 290 + (j - (name.length - 1) / 2) * 107),
          );
        }),
      }),
  );
  const sign = new T.PlaneGeometry(1.17, 4.6);
  const leaves: T.Matrix4[] = [],
    greens: T.Color[] = [];
  for (const side of [-1, 1]) {
    strip(
      7.6 * side,
      4.3,
      0.15,
      new T.MeshLambertMaterial({ color: "#b7b0a8" }),
    );
    for (let d = 0; d < period; d++) {
      const a = d + 0.5;
      box(
        5.51 * side,
        height(a),
        -a,
        0.22,
        0.37,
        1.08,
        "#e0d6c8",
        Math.atan(grade(a)),
      );
    }
    for (let i = 0; i < period / 12; i++) {
      const d = i * 12 + 6,
        z = -d,
        y = height(d),
        n = (i * 37 + (side + 1) * 3) % 8;
      const floors = 2 + ((i * 13 + (side + 1) * 2) % 6);
      const wall = [
        "#cbb09b",
        "#ebe2ce",
        "#e9b990",
        "#9aa6ad",
        "#d3cabc",
        "#8ca8b6",
      ][floors - 2];
      const roof = y + 4 + floors * 3;
      box(side * 14, (roof + y - 4) / 2, z, 10, roof - y + 4, 11.74, wall);
      box(side * 14, roof, z, 10.4, 0.39, 11.95, "#677385");
      box(side * 14, roof + 1, z, 4, 2, 5, "#97a1aa");
      for (let f = 0; f < floors; f++) {
        const fy = y + 5.4 + f * 3;
        box(side * 8.93, fy - 1.13, z, 0.39, 0.16, 11.7, "#766e68");
        for (let j = -2; j <= 2; j++) {
          const glass =
            Math.random() < 0.14 ? "#ffdc95" : f % 2 ? "#49647a" : "#395365";
          box(side * 8.96, fy, z + j * 2.21, 0.2, 1.83, 1.77, glass);
          box(side * 8.84, fy, z + j * 2.21, 0.05, 1.87, 0.07, "#bac5c9");
          box(side * 14 + j * 1.91, fy, z + 5.89, 1.38, 1.71, 0.08, glass);
        }
      }
      box(side * 8.91, y + 0.8, z, 0.25, 5.6, 10.7, "#304252");
      for (let j = -3; j <= 3; j++)
        box(side * 8.72, y + 1, z + j * 1.52, 0.18, 5.3, 0.12, "#e0b780");
      for (let j = 0; j < 14; j++)
        box(
          side * 8.37,
          y + 3.53,
          z - 5.2 + j * 0.8,
          1.66,
          0.47,
          0.801,
          j % 2 ? "#ffebc3" : palette[n],
        );
      box(side * 7.96, y + 5.83, z + 4, 1.23, 4.7, 0.32, "#38384c");
      mesh(town, sign, signs[n], side * 7.96, y + 5.83, z + 4.17);
      box(side * 6.2, y + 2.5, z, 0.14, 5.4, 0.14, "#344457");
      box(side * 5.55, y + 5.2, z, 1.44, 0.13, 0.16, "#344457");
      box(side * 4.99, y + 5.1, z, 0.88, 0.15, 0.37, "#ffeca6");
      const tree = d - 3;
      box(side * 6.84, height(tree) + 1.5, -tree, 0.34, 3, 0.34, "#674731");
      for (let j = 0; j < 9; j++) {
        const m = new T.Matrix4().makeRotationY(j);
        m.scale(new T.Vector3(0.92, 1.25, 0.97));
        m.setPosition(
          side * 6.84 + 0.65 * Math.cos(j * 2),
          height(tree) + 3.5 + Math.sin(j * 3),
          -tree + 0.95 * Math.sin(j * 2),
        );
        leaves.push(m);
        greens.push(
          new T.Color(["#5e933d", "#88ae3d", "#386e44", "#749a34"][j % 4]),
        );
      }
      for (let j = 0; j < 3; j++) {
        const a = d + j * 4 - 4;
        box(side * 5.87, height(a) + 0.59, -a, 0.18, 0.95, 0.18, "#e69230");
        box(side * 5.87, height(a) + 0.87, -a, 0.2, 0.15, 0.2, "#fffadc");
      }
      box(side * 24, y + 4, z, 8, 26 + Math.random() * 25, 11, "#8095a6");
    }
  }
  function batch(
    geo: T.BufferGeometry,
    transforms: T.Matrix4[],
    tints: T.Color[],
  ) {
    const material = new T.MeshLambertMaterial();
    for (let k = 0; k < period; k += 24) {
      const subset = transforms
        .map((m, i) => ({ m, i }))
        .filter(({ m }) => -m.elements[14] >= k && -m.elements[14] < k + 24);
      const group = new T.InstancedMesh(geo, material, subset.length);
      subset.forEach(({ m, i }, j) => {
        group.setMatrixAt(j, m);
        group.setColorAt(j, tints[i]);
      });
      town.add(group);
    }
  }
  batch(new T.BoxGeometry(), blocks, colors);
  batch(new T.IcosahedronGeometry(1, 0), leaves, greens);
  return town;
}
