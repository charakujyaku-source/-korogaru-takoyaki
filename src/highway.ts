import * as T from "three";
import { mesh, texture } from "./art.ts";
import { offset, turn, asphaltOffset, tileLength } from "./terrain.ts";

const roadLength = 120;
function asphalt() {
  const map = texture(1024, 1024, (c) => {
    c.fillStyle = "#46505e";
    c.fillRect(0, 0, 1024, 1024);
    for (let i = 0; i < 85000; i++) {
      c.fillStyle = i % 2 ? "#14172036" : "#fff6e939";
      c.fillRect(Math.random() * 1024, Math.random() * 1024, 2, 2);
    }
    for (const x of [0, 953]) {
      c.fillStyle = "#2e3543";
      c.fillRect(x, 0, 71, 1024);
      c.fillStyle = "#ffc652";
      c.fillRect(x + 30, 0, 10, 1024);
    }
    c.fillStyle = "#fff7da";
    for (const x of [82, 930]) c.fillRect(x, 0, 10, 1024);
    for (const x of [363, 649])
      for (const y of [0, 512]) c.fillRect(x, y, 12, 245);
  });
  map.wrapT = T.RepeatWrapping;
  map.repeat.y = roadLength / tileLength;
  map.anisotropy = 4;
  return map;
}
function signs() {
  return texture(768, 192, (c) => {
    c.fillStyle = "#086849";
    c.fillRect(0, 0, 768, 192);
    c.strokeStyle = "#ffffff";
    c.lineWidth = 6;
    c.strokeRect(5, 5, 758, 182);
    c.fillStyle = "#fff";
    c.font = "bold 48px sans-serif";
    c.textAlign = "center";
    c.fillText("湾岸線", 225, 87);
    c.fillText("市街方面", 540, 87);
    c.font = "bold 26px sans-serif";
    c.fillText("BAY ROUTE", 225, 132);
    c.fillText("CITY CENTER", 540, 132);
    for (const x of [77, 686]) {
      c.fillRect(x - 6, 62, 12, 81);
      c.beginPath();
      c.moveTo(x, 40);
      c.lineTo(x - 29, 80);
      c.lineTo(x + 29, 80);
      c.fill();
    }
  });
}
export function highway(scene: T.Scene) {
  const root = new T.Group();
  scene.add(root);
  const map = asphalt();
  const road = new T.PlaneGeometry(11.6, roadLength, 1, roadLength);
  road.rotateX(-Math.PI / 2);
  const vertices = road.attributes.position;
  mesh(root, road, new T.MeshBasicMaterial({ map }), 0, 0, -40).frustumCulled =
    false;
  const signMap = signs();
  const boards = Array.from({ length: 2 }, () =>
    mesh(
      root,
      new T.PlaneGeometry(8, 2),
      new T.MeshBasicMaterial({ map: signMap }),
    ),
  );
  const boxes = new T.InstancedMesh(
    new T.BoxGeometry(),
    new T.MeshLambertMaterial(),
    450,
  );
  boxes.frustumCulled = false;
  root.add(boxes);
  const part = new T.Object3D();
  let n = 0;
  function block(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    length: number,
    color: string,
    yaw = 0,
  ) {
    part.position.set(x, y, z);
    part.scale.set(w, h, length);
    part.rotation.y = yaw;
    part.updateMatrix();
    boxes.setMatrixAt(n, part.matrix);
    boxes.setColorAt(n++, new T.Color(color));
  }
  // Towers stand below and beyond the elevated roadway.
  const skyline = texture(128, 256, (c) => {
    c.fillStyle = "#748ca0";
    c.fillRect(0, 0, 128, 256);
    for (let i = 0; i < 6; i++)
      for (let j = 0; j < 18; j++) {
        c.fillStyle = Math.random() < 0.15 ? "#ffe2a0" : "#bdd6e3";
        c.fillRect(4 + 21 * i, 3 + j * 14, 15, 8);
      }
  });
  const towers = new T.InstancedMesh(
    new T.BoxGeometry(),
    new T.MeshLambertMaterial({ map: skyline }),
    64,
  );
  towers.frustumCulled = false;
  root.add(towers);
  return (active: boolean, d: number) => {
    root.visible = active;
    if (!active) return;
    map.offset.y = asphaltOffset(d);
    for (let i = 0; i < vertices.count; i += 2) {
      const x = offset(d, 40 - vertices.getZ(i));
      vertices.setX(i, x - 5.8);
      vertices.setX(i + 1, x + 5.8);
    }
    vertices.needsUpdate = true;
    n = 0;
    for (let i = 0; i < 2; i++) {
      const s = 36 + 60 * i - (d % 60),
        x = offset(d, s);
      boards[i].position.set(x, 6.45, -s + 0.2);
      block(x, 6.5, -s, 11.8, 0.28, 0.35, "#455364");
      for (const sign of [-1, 1])
        block(x + sign * 5.64, 3.25, -s, 0.22, 6.5, 0.22, "#596c79");
    }
    for (const side of [-1, 1]) {
      for (let i = -8; i < 47; i++) {
        const s = i * 2 - (d % 2),
          x = offset(d, s) + side * 5.65,
          slope = turn(d, s);
        const yaw = -Math.atan(slope);
        block(
          x,
          -0.31,
          -s,
          0.42,
          1.31,
          2.08 * Math.hypot(1, slope),
          "#788699",
          yaw,
        );
        if ((i + Math.floor(d / 2)) % 3 === 0)
          block(x - side * 0.28, 0.32, -s, 0.12, 0.15, 0.64, "#ffab2c", yaw);
      }
      for (let i = -1; i < 7; i++) {
        const s = i * 16 - (d % 16),
          x = offset(d, s) + side * 5.82;
        block(x, 3.9, -s, 0.14, 7.9, 0.14, "#405467");
        block(x - side * 0.89, 7.8, -s, 1.9, 0.14, 0.14, "#536574");
        block(x - side * 1.74, 7.74, -s, 0.74, 0.19, 0.35, "#fff6c7");
      }
      for (let i = 0; i < 32; i++) {
        const s = i * 4 - 20 - (d % 4),
          index = i + Math.floor(d / 4);
        const h = 10 + 17 * Math.sin(index * 7.37 + side) ** 2;
        part.position.set(
          offset(d, s) + side * (20 + 13 * Math.sin(index * 3.28) ** 2),
          h / 2 - 12,
          -s,
        );
        part.scale.set(6, h, 4);
        part.rotation.y = 0;
        part.updateMatrix();
        towers.setMatrixAt(i + (side > 0 ? 32 : 0), part.matrix);
      }
    }
    towers.instanceMatrix.needsUpdate = true;
    boxes.count = n;
    boxes.instanceMatrix.needsUpdate = true;
    boxes.instanceColor!.needsUpdate = true;
  };
}
