import { dominant, ingredients, type Mix, type Ingredient } from "./stats.ts";
import * as T from "three";
export function texture(
  w: number,
  h: number,
  paint: (c: CanvasRenderingContext2D) => void,
) {
  const a = document.createElement("canvas");
  a.width = w;
  a.height = h;
  paint(a.getContext("2d")!);
  const map = new T.CanvasTexture(a);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}
export const mat = (color: string, shine = 8) =>
  new T.MeshPhongMaterial({ color, shininess: shine });
export function mesh(
  parent: T.Object3D,
  geo: T.BufferGeometry,
  m: T.Material,
  x = 0,
  y = 0,
  z = 0,
) {
  const obj = new T.Mesh(geo, m);
  obj.position.set(x, y, z);
  parent.add(obj);
  return obj;
}
export function dumpling() {
  const ball = new T.Group();
  const crust = texture(512, 256, (c) => {
    c.fillStyle = "#ef983a";
    c.fillRect(0, 0, 512, 256);
    for (let i = 0; i < 16000; i++) {
      c.fillStyle = i % 3 ? "#92300729" : "#ffeb8966";
      c.beginPath();
      c.arc(
        Math.random() * 512,
        Math.random() * 256,
        Math.random() ** 5 * 5 + 0.3,
        0,
        7,
      );
      c.fill();
    }
  });
  const skin = new T.MeshPhongMaterial({
    map: crust,
    bumpMap: crust,
    bumpScale: 0.015,
    shininess: 18,
  });
  mesh(ball, new T.SphereGeometry(0.8, 64, 40), skin);
  const sauce = new T.SphereGeometry(0.823, 80, 32, 0, Math.PI * 2, 0, 1.28);
  const p = sauce.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const a = Math.atan2(p.getZ(i), p.getX(i));
    const v = 1 - sauce.attributes.uv.getY(i);
    const angle =
      1.22 * v +
      v ** 5 *
        (0.08 * Math.sin(9 * a) +
          0.26 * Math.cos(6 * a) ** 8 +
          0.055 * Math.sin(17 * a));
    const r = 0.825 - 0.03 * v ** 30;
    p.setXYZ(
      i,
      r * Math.sin(angle) * Math.cos(a),
      r * Math.cos(angle),
      r * Math.sin(angle) * Math.sin(a),
    );
  }
  sauce.computeVertexNormals();
  const glaze = mat("#78250e", 50);
  glaze.specular.set("#c78353");
  mesh(ball, sauce, glaze);
  const mayo = mat("#fff0ba", 38);
  for (let i = -3; i <= 3; i++) {
    const pts = [];
    for (let j = 0; j <= 24; j++) {
      const x = (j / 12 - 1) * Math.sqrt(0.535 - (i * 0.19) ** 2);
      const z = i * 0.19 + 0.065 * Math.sin(x * 9 + i * 0.45);
      pts.push(new T.Vector3(x, Math.sqrt(0.84 ** 2 - x * x - z * z), z));
    }
    mesh(
      ball,
      new T.TubeGeometry(new T.CatmullRomCurve3(pts), 32, 0.028, 7),
      mayo,
    );
  }
  const bits = [mat("#246625"), mat("#468727"), mat("#124423"), mat("#e9ad72")];
  const flakes = new T.InstancedMesh(new T.BoxGeometry(), mat("#ffffff"), 95);
  const flake = new T.Object3D();
  ball.add(flakes);
  for (let i = 0; i < flakes.count; i++) {
    const a = i * 2.4,
      r = 0.67 * Math.sqrt(Math.random());
    flake.scale.set(0.045, 0.016, i % 4 === 3 ? 0.17 : 0.073);
    flake.position.set(
      r * Math.sin(a),
      Math.sqrt(0.855 ** 2 - r * r),
      r * Math.cos(a),
    );
    flake.rotation.set(Math.random(), i, Math.random());
    flake.updateMatrix();
    flakes.setMatrixAt(i, flake.matrix);
    flakes.setColorAt(i, bits[i % 4].color);
  }
  face(ball, mayo);
  const chips = new T.InstancedMesh(
    new T.IcosahedronGeometry(1, 0),
    mat("#ffffff", 24),
    100,
  );
  chips.name = "ingredients";
  chips.frustumCulled = false;
  chips.count = 0;
  ball.add(chips);
  return ball;
}
// An octopus with a raised brow, a siphon and eight curled feet.
export function octopus() {
  const body = new T.Group();
  const red = mat("#ee3925", 32),
    pink = mat("#ff9777"),
    ink = mat("#342037");
  const sphere = new T.SphereGeometry(1, 16, 12);
  mesh(body, sphere, red).scale.set(0.53, 0.58, 0.5);
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    mesh(
      body,
      sphere,
      red,
      0.42 * Math.cos(a),
      -0.42,
      0.42 * Math.sin(a),
    ).scale.set(0.21, 0.17, 0.21);
  }
  for (const side of [-1, 1]) {
    mesh(body, sphere, ink, side * 0.196, 0.08, 0.47).scale.set(
      0.055,
      0.096,
      0.045,
    );
    mesh(body, sphere, pink, side * 0.33, -0.06, 0.388).scale.set(
      0.083,
      0.045,
      0.037,
    );
  }
  mesh(body, new T.TorusGeometry(0.116, 0.052, 8, 18), pink, 0, -0.12, 0.52);
  mesh(body, sphere, ink, 0, -0.12, 0.51).scale.set(0.1, 0.1, 0.035);
  return body;
}
export function pickup(type: string) {
  const group = new T.Group();
  if (type === "rock") {
    const stone = mesh(
      group,
      new T.DodecahedronGeometry(0.78, 0),
      mat("#65687a"),
      0,
      0.55,
    );
    stone.scale.set(1.13, 0.9, 1);
    stone.rotation.set(0.29, 0.5, 0.3);
    mesh(
      group,
      new T.IcosahedronGeometry(0.36),
      mat("#9495a2"),
      0.58,
      0.24,
      0.45,
    );
  } else if (type === "cone") {
    const red = mat("#ff3c0e"),
      white = mat("#fffce9");
    mesh(group, new T.BoxGeometry(1.06, 0.14, 1.06), red, 0, 0.07);
    for (let i = 0; i < 5; i++)
      mesh(
        group,
        new T.CylinderGeometry(
          0.46 - (i + 1) * 0.077,
          0.46 - i * 0.077,
          0.29,
          24,
        ),
        i % 2 ? white : red,
        0,
        0.28 + i * 0.29,
      );
  } else if (type === "flour") {
    const paper = mat("#ffeab8");
    const red = mat("#ed4836");
    const label = texture(256, 320, (c) => {
      c.fillStyle = "#fff6db";
      c.fillRect(0, 0, 256, 320);
      c.fillStyle = "#d13920";
      c.fillRect(0, 0, 256, 55);
      c.fillRect(0, 268, 256, 52);
      c.textAlign = "center";
      c.fillStyle = "white";
      c.font = "bold 34px sans-serif";
      c.fillText("FLOUR", 128, 40);
      c.fillStyle = "#442719";
      c.font = "900 78px sans-serif";
      c.fillText("小麦粉", 128, 232);
      c.fillStyle = "#e9a228";
      for (let j = 0; j < 3; j++)
        for (const side of [-1, 1]) {
          c.beginPath();
          c.ellipse(128 + side * 17, 80 + j * 26, 10, 22, side * 0.85, 0, 7);
          c.fill();
        }
    });
    mesh(group, new T.BoxGeometry(1.35, 1.68, 0.7), paper, 0, 0.99);
    mesh(
      group,
      new T.PlaneGeometry(1.36, 1.68),
      new T.MeshBasicMaterial({ map: label }),
      0,
      0.99,
      0.36,
    );
    mesh(group, new T.BoxGeometry(1.43, 0.14, 0.76), red, 0, 1.83);
    mesh(
      group,
      new T.TorusGeometry(0.89, 0.044, 8, 36),
      new T.MeshBasicMaterial({ color: 0xffd845 }),
      0,
      0.1,
    ).rotation.x = Math.PI / 2;
  } else if (type === "stall") {
    const wood = mat("#814227"),
      red = mat("#db3928"),
      cream = mat("#ffebae");
    mesh(group, new T.BoxGeometry(2.4, 0.9, 1.4), wood, 0, 0.55);
    mesh(group, new T.BoxGeometry(2.6, 0.13, 1.6), cream, 0, 1);
    for (const side of [-1, 1]) {
      mesh(group, new T.BoxGeometry(0.1, 1.5, 0.12), wood, side * 1.08, 1.6);
      mesh(
        group,
        new T.CylinderGeometry(0.27, 0.27, 0.18, 12),
        mat("#433132"),
        side * 0.82,
        0.27,
        0.7,
      ).rotation.x = Math.PI / 2;
    }
    for (let j = -3; j <= 3; j++)
      mesh(
        group,
        new T.BoxGeometry(0.39, 0.32, 1.88),
        j % 2 ? red : cream,
        j * 0.39,
        2.26,
      ).rotation.x = 0.14;
    for (let j = -2; j <= 2; j++)
      mesh(
        group,
        new T.SphereGeometry(0.16, 10, 8),
        mat("#b44a18"),
        j * 0.34,
        1.19,
        0.27,
      );
  } else if (type === "house") {
    const wall = mat("#ffdaa3"),
      roof = mat("#bc452c"),
      window = mat("#417891");
    mesh(group, new T.BoxGeometry(2.65, 1.86, 2.18), wall, 0, 0.93);
    mesh(group, new T.ConeGeometry(2.25, 1.38, 4), roof, 0, 2.48).rotation.y =
      Math.PI / 4;
    mesh(
      group,
      new T.BoxGeometry(0.47, 1.15, 0.1),
      mat("#854e39"),
      0,
      0.58,
      1.1,
    );
    for (const x of [-0.84, 0.84]) {
      mesh(group, new T.BoxGeometry(0.62, 0.63, 0.11), window, x, 1.04, 1.1);
      mesh(group, new T.BoxGeometry(0.06, 0.65, 0.12), wall, x, 1.04, 1.12);
    }
    mesh(group, new T.BoxGeometry(0.36, 1, 0.39), roof, 0.77, 2.5, -0.38);
  } else if (type === "tower") {
    const map = texture(128, 256, (c) => {
      c.fillStyle = "#213659";
      c.fillRect(0, 0, 128, 256);
      for (let i = 0; i < 5; i++)
        for (let j = 0; j < 10; j++) {
          c.fillStyle = Math.random() < 0.45 ? "#ffe294" : "#589bc3";
          c.fillRect(6 + i * 24, 5 + j * 25, 18, 17);
        }
    });
    mesh(
      group,
      new T.BoxGeometry(2.25, 4.6, 2.25),
      new T.MeshBasicMaterial({ map }),
      0,
      2.3,
    );
    mesh(group, new T.BoxGeometry(1.3, 0.52, 1.4), mat("#788fac"), 0, 4.83);
    mesh(group, new T.CylinderGeometry(0.04, 0.07, 1), mat("#ff8143"), 0, 5.56);
  } else if (type === "mountain") {
    const rock = mat("#846047"),
      snow = mat("#f9ffff"),
      forest = mat("#269062");
    for (const [x, z, r, h] of [
      [-0.69, 0.24, 0.77, 1.7],
      [0.76, 0.41, 0.71, 1.53],
      [0, -0.22, 1.21, 3.2],
    ]) {
      mesh(
        group,
        new T.CylinderGeometry(r * 0.7, r, h * 0.3, 9),
        forest,
        x,
        h * 0.15,
        z,
      );
      mesh(
        group,
        new T.CylinderGeometry(r * 0.33, r * 0.7, h * 0.37, 9),
        rock,
        x,
        h * 0.485,
        z,
      );
      mesh(
        group,
        new T.ConeGeometry(r * 0.33, h * 0.33, 9),
        snow,
        x,
        h * 0.835,
        z,
      );
    }
  } else if (type === "planet") {
    const map = texture(512, 256, (c) => {
      for (let j = 0; j < 256; j++) {
        c.fillStyle =
          "hsl(" +
          (22 + 8 * Math.sin(j * 0.15)) +
          ",85%," +
          (60 +
            14 * Math.sin(j * 0.2) +
            7 * Math.cos(j * 0.45) +
            Math.random() * 6) +
          "%)";
        c.fillRect(0, j, 512, 1);
      }
    });
    mesh(
      group,
      new T.SphereGeometry(1.26, 40, 28),
      new T.MeshPhongMaterial({ map }),
      0,
      1.3,
    ).rotation.z = 0.33;
    mesh(
      group,
      new T.RingGeometry(1.58, 2.1, 56),
      new T.MeshBasicMaterial({
        color: "#ffdd98",
        side: T.DoubleSide,
        transparent: true,
        opacity: 0.72,
      }),
      0,
      1.3,
    ).rotation.set(1.38, 0.23, 0.1);
  }
  return group;
}

// Each clone owns its instance buffers. Colours are assigned by absorbed share.
export function coat(ball: T.Group, mix: Mix) {
  const entries = Object.entries(mix) as [Ingredient, number][];
  const key = JSON.stringify(mix);
  if (ball.userData.coat === key) return;
  ball.userData.coat = key;
  const chips = ball.getObjectByName("ingredients") as T.InstancedMesh;
  const main = dominant(mix);
  const crust = ball.children[0] as T.Mesh<
    T.BufferGeometry,
    T.MeshPhongMaterial
  >;
  if (!ball.userData.independentSkin) {
    crust.material = crust.material.clone();
    ball.userData.independentSkin = true;
  }
  const skin = crust.material;
  skin.color.set("#ffffff");
  skin.emissive.set("#000000");
  if (main !== "flour") {
    const tint = new T.Color(ingredients[main][1]);
    const intensity = Math.min(0.92, 0.32 + (mix[main] ?? 0));
    skin.color.lerp(tint, intensity);
    skin.emissive.copy(tint).multiplyScalar(intensity * 0.22);
  }
  let n = 0;
  const part = new T.Object3D();
  for (const [kind, share] of entries) {
    if (!share || kind === "flour" || (kind === "sauce" && share < 0.2))
      continue;
    const color = new T.Color(ingredients[kind][1]);
    const count = Math.max(1, Math.floor(share * 90), kind === main ? 8 : 0);
    for (let j = 0; j < count && n < 100; j++, n++) {
      const y = ((n * 0.618034) % 1) * 2 - 1;
      const r = Math.sqrt(1 - y * y),
        a = n * 2.145;
      part.position
        .set(Math.cos(a) * r, y, Math.sin(a) * r)
        .multiplyScalar(0.825);
      part.lookAt(0, 0, 0);
      part.rotateZ(n * 2.4);
      part.scale.set(0.125, 0.095, kind === "stone" ? 0.12 : 0.055);
      part.updateMatrix();
      chips.setMatrixAt(n, part.matrix);
      chips.setColorAt(n, color);
    }
  }
  chips.count = n;
  chips.instanceMatrix.needsUpdate = true;
  if (chips.instanceColor) chips.instanceColor.needsUpdate = true;
}

function face(ball: T.Group, mayo: T.Material) {
  const eyes = mat("#241529", 60);
  for (const side of [-1, 1]) {
    mesh(
      ball,
      new T.SphereGeometry(0.062, 16, 12),
      eyes,
      0.286 * side,
      0.014,
      0.744,
    ).scale.y = 1.38;
    mesh(
      ball,
      new T.SphereGeometry(0.017),
      mayo,
      0.286 * side - 0.015,
      0.045,
      0.801,
    );
  }
  mesh(
    ball,
    new T.TorusGeometry(0.097, 0.018, 8, 24, Math.PI),
    eyes,
    0,
    -0.075,
    0.792,
  ).rotation.z = Math.PI;
}
export function watermelon() {
  const g = new T.Group();
  const rind = texture(512, 256, (c) => {
    c.fillStyle = "#9bd83b";
    c.fillRect(0, 0, 512, 256);
    for (let i = 0; i < 14; i++) {
      for (let y = 0; y < 256; y++) {
        const wobble =
          3 * Math.sin(y * 0.091 + i * 3) +
          1.5 * Math.sin(y * 0.28 + i) +
          Math.sin(y * 2.4);
        const x = ((i + 0.5) * 512) / 14 + wobble;
        const w = 6 + 2 * Math.sin(y * 0.15 + i) + 1.5 * Math.cos(1.6 * y);
        c.fillStyle = "#489636";
        c.fillRect(x - w - 3, y, 2 * w + 6, 1);
        c.fillStyle = "#12572e";
        c.fillRect(x - w, y, 2 * w, 1);
      }
    }
    const spot = c.createRadialGradient(128, 128, 4, 128, 128, 51);
    spot.addColorStop(0, "#bce968");
    spot.addColorStop(0.68, "#aade59ee");
    spot.addColorStop(1, "#aade5900");
    c.fillStyle = spot;
    c.fillRect(74, 74, 108, 108);
  });
  mesh(
    g,
    new T.SphereGeometry(0.8, 48, 32),
    new T.MeshPhongMaterial({ map: rind, shininess: 23 }),
  );
  face(g, mat("#fffce0"));
  const stalk = mesh(
    g,
    new T.CylinderGeometry(0.025, 0.045, 0.14, 8),
    mat("#516527"),
    0,
    0.845,
    0,
  );
  stalk.rotation.z = 0.26;
  return g;
}
