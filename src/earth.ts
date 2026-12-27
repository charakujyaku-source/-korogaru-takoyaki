import * as T from "three";
import { mesh, texture } from "./art.ts";
// The local tangent at the player is horizontal. The path follows the planet's surface.
const radius = 88;
export function earthY(x: number, z: number) {
  return Math.sqrt(Math.max(0, radius ** 2 - x * x - z * z)) - radius;
}
export function earth(scene: T.Scene) {
  const root = new T.Group();
  scene.add(root);
  const surface = texture(2048, 1024, (c) => {
    c.fillStyle = "#136db5";
    c.fillRect(0, 0, 2048, 1024);
    // Layered shorelines, forests and inland ridges
    for (let i = 0; i < 260; i++) {
      const x = Math.random() * 2048,
        y = Math.random() * 1024,
        r = 5 + Math.random() ** 2 * 108,
        phase = i * 0.71;
      const contour = new Path2D();
      for (let k = 0; k < 100; k++) {
        const a = (k * Math.PI) / 50;
        const length =
          r *
          (0.78 +
            0.12 * Math.sin(a * 4 + phase) +
            0.1 * Math.cos(a * 7) +
            0.14 * Math.random());
        contour.lineTo(length * Math.cos(a), 0.68 * length * Math.sin(a));
      }
      contour.closePath();
      c.save();
      c.translate(x, y);
      c.rotate(i);
      for (const [size, color] of [
        [1.13, "#21b0c9"],
        [1, "#ffe399"],
        [0.91, "#80bc55"],
        [0.71, "#358559"],
        [0.36, "#397757"],
      ] as const) {
        c.save();
        c.scale(size, size);
        c.fillStyle = color;
        c.fill(contour);
        c.restore();
      }
      c.restore();
    }
    for (let i = 0; i < 2400; i++) {
      c.fillStyle = "#ffffff25";
      c.fillRect(
        Math.random() * 2048,
        Math.random() * 1024,
        Math.random() * 15,
        1,
      );
    }
  });
  const globe = mesh(
    root,
    new T.SphereGeometry(radius, 192, 128),
    new T.MeshBasicMaterial({ map: surface }),
    0,
    -radius,
  );
  globe.rotation.order = "XYZ";
  globe.rotation.z = Math.PI / 2;
  const course = texture(512, 512, (c) => {
    c.fillStyle = "#08295577";
    c.fillRect(0, 0, 512, 512);
    c.fillStyle = "#e6fcff";
    for (const x of [2, 504]) c.fillRect(x, 0, 6, 512);
    for (const x of [171, 337])
      for (let j = 0; j < 512; j += 128) c.fillRect(x, j, 4, 51);
  });
  course.wrapT = T.RepeatWrapping;
  course.repeat.y = 6;
  const strip = new T.PlaneGeometry(9.6, 72, 12, 96);
  strip.rotateX(-Math.PI / 2);
  const pos = strip.attributes.position;
  for (let i = 0; i < pos.count; i++)
    pos.setY(i, earthY(pos.getX(i), pos.getZ(i) - 23) + 0.06);
  mesh(
    root,
    strip,
    new T.MeshBasicMaterial({
      map: course,
      transparent: true,
      depthWrite: false,
    }),
    0,
    0,
    -23,
  );
  const cloudMat = new T.MeshBasicMaterial({ color: 0xf5fdff });
  const clouds = new T.InstancedMesh(
    new T.IcosahedronGeometry(1, 1),
    cloudMat,
    180,
  );
  const part = new T.Object3D();
  for (let i = 0; i < 180; i++) {
    const cluster = Math.floor(i / 6);
    const x =
      (cluster % 2 ? 1 : -1) * (12 + 9 * Math.sin(cluster * 45) ** 2) +
      Math.cos(i) * 2;
    const z = (cluster % 15) * 5 - 58 + Math.sin(i) * 2;
    part.position.set(x, earthY(x, z) + 2 + Math.cos(i * 2), z);
    part.scale.set(1.6 + (i % 3), 1, 2.1);
    part.updateMatrix();
    clouds.setMatrixAt(i, part.matrix);
  }
  root.add(clouds);
  return (active: boolean, distance: number) => {
    root.visible = active;
    globe.rotation.x = -distance / radius;
    course.offset.y = -distance / 12;
    clouds.rotation.x = 0.012 * Math.sin(distance / 28);
  };
}
