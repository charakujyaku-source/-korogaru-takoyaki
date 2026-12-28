import { earth } from "./earth.ts";
import * as T from "three";
import { mat, mesh, texture } from "./art.ts";
import { offset, turn } from "./terrain.ts";
import type { Run } from "./game.ts";

function district(high: boolean, market = false) {
  const district = new T.Group();
  const map = texture(512, 512, (c) => {
    if (market) {
      c.fillStyle = "#bd8a6e";
      c.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 32; i++)
        for (let j = 0; j < 16; j++) {
          c.fillStyle = ["#eac9a1", "#e8bb97", "#d9ac8c"][(i + j * 2) % 3];
          c.fillRect(i * 16, j * 32, 15, 31);
        }
      for (const x of [167, 341]) {
        c.fillStyle = "#885342";
        c.fillRect(x, 0, 4, 512);
      }
      return;
    }
    c.fillStyle = high ? "#333354" : "#78a35d";
    c.fillRect(0, 0, 512, 512);
    c.fillStyle = high ? "#464c71" : "#c3be9a";
    c.fillRect(0, 192, 512, 112);
    c.fillStyle = high ? "#253051" : "#e0c695";
    c.fillRect(136, 0, 240, 512);
    c.fillStyle = high ? "#ffbd61" : "#fbf2de";
    for (const x of [144, 364]) c.fillRect(x, 0, 4, 512);
    for (const x of [218, 292])
      for (let j = 0; j < 512; j += 64) c.fillRect(x, j, 3, 25);
  });
  map.wrapT = T.RepeatWrapping;
  map.repeat.y = 7;
  mesh(
    district,
    new T.PlaneGeometry(32, 224),
    new T.MeshBasicMaterial({ map }),
    0,
    -0.02,
    -90,
  ).rotation.x = -Math.PI / 2;
  const box = new T.BoxGeometry();
  const buildings = new T.InstancedMesh(
    box,
    new T.MeshLambertMaterial(),
    market ? 900 : 320,
  );
  const dummy = new T.Object3D();
  let n = 0;
  function block(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    color: string,
  ) {
    dummy.position.set(x, y, z);
    dummy.scale.set(w, h, d);
    dummy.updateMatrix();
    buildings.setMatrixAt(n, dummy.matrix);
    buildings.setColorAt(n++, new T.Color(color));
  }
  const signs = market
    ? ["たこ焼", "青果店", "甘味処", "魚 市"].map(
        (name, i) =>
          new T.MeshBasicMaterial({
            map: texture(512, 128, (c) => {
              c.fillStyle = ["#ba3019", "#176754", "#7a3755", "#23568a"][i];
              c.fillRect(0, 0, 512, 128);
              c.strokeStyle = "#ffe8af";
              c.lineWidth = 5;
              c.strokeRect(6, 6, 500, 116);
              c.fillStyle = "#fff5d2";
              c.font = "bold 84px sans-serif";
              c.textAlign = "center";
              c.fillText(name, 256, 95);
            }),
          }),
      )
    : [];
  const board = new T.PlaneGeometry(5.6, 1.4);
  for (let i = 0; i < 20; i++)
    for (const side of [-1, 1]) {
      const x = side * (10 + Math.random() * 2),
        z = 14 - i * 8;
      if (market) {
        const index = (i + (side > 0 ? 2 : 0)) % 4;
        const color = ["#d73922", "#208870", "#aa4368", "#286bb2"][index];
        block(side * 10, 3, z, 5, 7, 7.98, "#ffe3af");
        block(side * 7.4, 2, z, 0.2, 4, 7.9, "#6e3527");
        for (let k = -2; k <= 2; k++)
          block(side * 7.23, 1.5, z + k * 1.45, 0.18, 2.75, 1.25, "#ffbd62");
        block(side * 6.82, 3.28, z, 1.75, 0.24, 7.8, color);
        for (let k = -3; k <= 3; k++)
          block(
            side * 6,
            3.07,
            z + k * 1.1,
            0.18,
            0.5,
            1.1,
            k % 2 ? color : "#fff1c1",
          );
        block(side * 7.3, 6.45, z, 1.25, 0.45, 8, "#553331");
        mesh(district, board, signs[index], side * 7.4, 5, z).rotation.y =
          (-side * Math.PI) / 2;
        if (side === 1 && i % 2 === 0) {
          block(0, 6.25, z, 14.8, 0.05, 0.05, "#3c2734");
          for (let k = -4; k <= 4; k++)
            block(
              k * 1.45,
              5.89,
              z,
              0.52,
              0.73,
              0.5,
              k % 2 ? "#fff4ad" : "#fa3824",
            );
        }
        continue;
      }
      const h = high ? 6 + Math.random() * 13 : 2 + Math.random() * 2;
      block(x, h / 2, z, 4, h, 4, high ? "#35346a" : "#fff5c9");
      block(x, h, z, 4.4, 0.52, 4.4, high ? "#786497" : "#c35e46");
      for (let j = 0; j < 4; j++)
        block(
          x - side * 2,
          (h * (j + 1)) / 5,
          z,
          0.12,
          0.13,
          3.6,
          high ? "#ffcf82" : "#587080",
        );
      block(side * 17, 0, z, 6, h * 2, 7, high ? "#463b74" : "#508250");
    }
  buildings.count = n;
  district.add(buildings);
  return district;
}

export function worlds(scene: T.Scene) {
  const updateEarth = earth(scene);
  const market = district(false, true),
    suburb = district(false),
    metro = district(true);
  const cosmos = new T.Group(),
    hole = new T.Group();
  scene.add(market, suburb, metro, cosmos, hole);
  const dots = new T.BufferGeometry();
  const stars = Array.from({ length: 5400 }, () => Math.random() * 120 - 60);
  dots.setAttribute("position", new T.Float32BufferAttribute(stars, 3));
  cosmos.add(
    new T.Points(
      dots,
      new T.PointsMaterial({ color: "#eff8ff", size: 0.12, fog: false }),
    ),
  );
  const planet = mesh(
    cosmos,
    new T.SphereGeometry(13, 48, 32),
    mat("#457cde"),
    -21,
    4,
    -43,
  );
  mesh(
    cosmos,
    new T.TorusGeometry(13.3, 0.17, 8, 80),
    new T.MeshBasicMaterial({ color: "#78eaff" }),
    -21,
    4,
    -43,
  );
  const path = texture(128, 256, (c) => {
    c.fillStyle = "#a5c8ff";
    for (const x of [2, 43, 84, 125]) c.fillRect(x, 0, 1, 256);
    c.fillRect(0, 0, 128, 2);
  });
  path.wrapT = T.RepeatWrapping;
  path.repeat.y = 18;
  const spaceRoad = mesh(
    cosmos,
    new T.PlaneGeometry(10, 108),
    new T.MeshBasicMaterial({ map: path, transparent: true, opacity: 0.44 }),
    0,
    0,
    -45,
  );
  spaceRoad.rotation.x = -Math.PI / 2;
  const core = mesh(
    hole,
    new T.SphereGeometry(1.15, 48, 32),
    new T.MeshBasicMaterial({ color: 0x020109 }),
  );
  const light = new T.MeshBasicMaterial({ color: "#fff3bc" });
  mesh(core, new T.TorusGeometry(1.16, 0.035, 12, 100), light);
  const disk = new T.Group();
  hole.add(disk);
  for (let i = 0; i < 38; i++) {
    const r = 1.2 + i * 0.066;
    const band = mesh(
      disk,
      new T.RingGeometry(r, r + 0.072, 100),
      new T.MeshBasicMaterial({
        color: i < 5 ? "#fff8c7" : i < 18 ? "#ff9b28" : "#ee3e58",
        side: T.DoubleSide,
        transparent: true,
        opacity: (1 - i / 38) * (0.48 + Math.random() * 0.52),
        blending: T.AdditiveBlending,
        depthWrite: false,
      }),
    );
    band.rotation.z = i;
  }
  const swirl = new T.InstancedMesh(new T.SphereGeometry(1, 5, 4), light, 145);
  hole.add(swirl);
  let formed = 0;
  const rails = new T.InstancedMesh(
    new T.BoxGeometry(),
    new T.MeshLambertMaterial(),
    120,
  );
  rails.frustumCulled = false;
  scene.add(rails);
  const part = new T.Object3D();
  const debris = new T.InstancedMesh(
    new T.BoxGeometry(),
    new T.MeshLambertMaterial(),
    24,
  );
  scene.add(debris);
  let previous = -1,
    collapseAt: number | null = null;
  return (g: Run, t: number, x: number, y: number) => {
    const level = g.stage,
      space = g.inSpace;
    updateEarth(g.onEarth, g.distance);
    if (previous !== level) {
      previous = level;
      document.body.dataset.world = String(level);
      scene.fog = space
        ? null
        : new T.FogExp2(
            ["#c5e4ef", "#ffc796", "#fff6cc", "#dd96ad", "#b6e8ff"][level],
            level ? 0.018 : 0.012,
          );
    }
    market.visible = level === 1;
    suburb.visible = level === 2;
    metro.visible = level === 3;
    market.position.z = suburb.position.z = metro.position.z = g.distance % 32;
    cosmos.visible = space;
    spaceRoad.visible = !g.won;
    cosmos.children[0].rotation.z = g.time * 0.018;
    path.offset.y = -g.distance / 6;
    planet.rotation.y = t * 0.05;
    if (!hole.visible && g.won) formed = t;
    hole.visible = g.won;
    if (g.won) {
      hole.position.set(0, 0, 0);
      disk.rotation.set(1.32, 0, 0.22, "ZXY");
      disk.rotation.z = 0.22 + 0.12 * Math.sin(t);
      hole.scale.setScalar(
        Math.min(1, (t - formed) * 1.5 + 0.01) * (1 + 0.04 * Math.sin(t * 3)),
      );
      for (let i = 0; i < swirl.count; i++) {
        const u = (t * 0.34 + i * 0.618) % 1,
          r = 1 + 4.8 * (1 - u) ** 2,
          a = i * 4.31 + u * 11;
        part.position.set(
          Math.sin(a) * r,
          Math.sin(a) * r * 0.2 + Math.cos(a) * r * 0.29,
          Math.cos(a) * r,
        );
        part.scale.setScalar(0.024 * (1 - u * 0.65));
        part.updateMatrix();
        swirl.setMatrixAt(i, part.matrix);
      }
      swirl.instanceMatrix.needsUpdate = true;
    }
    rails.visible = level === 0;
    if (rails.visible) {
      let n = 0;
      for (const side of [-1, 1])
        for (let i = -3; i < 27; i++) {
          const d = Math.floor(g.distance / 3) * 3 + i * 3;
          if (g.breach && Math.sign(x) === side && Math.abs(g.distance - d) < 4)
            continue;
          for (const post of [false, true]) {
            part.position.set(
              side * 5.21 + offset(g.distance, d - g.distance),
              post ? 0.51 : 0.84,
              g.distance - d,
            );
            const slope = turn(g.distance, d - g.distance);
            part.rotation.set(0, -Math.atan(slope), 0);
            if (post) part.scale.set(0.16, 1.02, 0.16);
            else part.scale.set(0.16, 0.39, 3.17 * Math.hypot(1, slope));
            part.updateMatrix();
            rails.setMatrixAt(n, part.matrix);
            rails.setColorAt(
              n++,
              new T.Color(post ? "#687688" : g.ready ? "#ffae23" : "#dae6ee"),
            );
          }
        }
      rails.count = n;
      rails.instanceMatrix.needsUpdate = true;
      rails.instanceColor!.needsUpdate = true;
    }
    if (!g.collapsed) collapseAt = null;
    if (g.collapsed) {
      collapseAt ??= t;
      const age = Math.min(1, (t - collapseAt) / 0.95);
      debris.visible = !g.vanished && age < 1;
      for (let i = 0; i < 24; i++) {
        const a = i * 2.4;
        part.position.set(
          x + Math.sin(a) * age * (1 + (i % 4)),
          y + Math.max(0.12, 0.65 + age * (3 + (i % 5)) - age * age * 10),
          Math.cos(a) * age * 2,
        );
        part.scale.setScalar((0.12 + (i % 4) * 0.07) * (1 - age ** 4));
        part.rotation.set(age * 5, i, age * 9);
        part.updateMatrix();
        debris.setMatrixAt(i, part.matrix);
        debris.setColorAt(i, new T.Color(i % 3 ? "#e59538" : "#672714"));
      }
      debris.instanceMatrix.needsUpdate = true;
      debris.instanceColor!.needsUpdate = true;
      return;
    }
    const e = g.event;
    const u = e ? (g.time - e.time) / 0.64 : 2;
    debris.visible = u < 1 && !g.won;
    if (e && debris.visible) {
      for (let i = 0; i < 24; i++) {
        const a = i * 2.4 + u * 3,
          r = Math.sin(u * Math.PI) * (1 + (i % 4) * 0.5);
        part.position.set(
          T.MathUtils.lerp(e.x * 4.88, x, u) + Math.sin(a) * r,
          y + 0.8 + Math.sin(u * Math.PI) * (1 + (i % 5) * 0.64),
          Math.cos(a) * r - 1 + u,
        );
        part.scale.setScalar((0.13 + (i % 4) * 0.075) * (1 - u));
        part.rotation.set(a, u * 12, i);
        part.updateMatrix();
        debris.setMatrixAt(i, part.matrix);
        debris.setColorAt(
          i,
          new T.Color(
            i % 3 ? "#ffcb61" : e.type === "house" ? "#c6512c" : "#fff8dc",
          ),
        );
      }
      debris.instanceMatrix.needsUpdate = true;
      debris.instanceColor!.needsUpdate = true;
    }
  };
}
