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
  return ball;
}
export function pickup(type: string) {
  const group = new T.Group();
  if (type === "cone") {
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
  } else {
    const path = new T.Shape();
    if (type === "star") {
      for (let i = 0; i < 10; i++) {
        const r = i % 2 ? 0.33 : 0.71,
          a = (-i * Math.PI) / 5;
        const x = r * Math.sin(a),
          y = r * Math.cos(a);
        if (i) path.lineTo(x, y);
        else path.moveTo(x, y);
      }
    } else {
      path.moveTo(0, -0.57);
      for (const s of [1, -1]) {
        if (s === 1) path.bezierCurveTo(1.5, 0.45, 0.29, 0.94, 0, 0.32);
        else path.bezierCurveTo(-0.29, 0.94, -1.5, 0.45, 0, -0.57);
      }
    }
    const m = mat(type === "star" ? "#ffbe00" : "#ff1242", 60);
    m.emissive.set(type === "star" ? "#ac5600" : "#981022");
    mesh(
      group,
      new T.ExtrudeGeometry(path, {
        depth: 0.13,
        bevelSize: 0.052,
        bevelThickness: 0.055,
      }),
      m,
      0,
      1,
    );
  }
  return group;
}
