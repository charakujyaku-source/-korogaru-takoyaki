import type { Run } from "./game.ts";
const canvas = document.querySelector("canvas")!,
  c = canvas.getContext("2d")!;
const ink = "#312840",
  cream = "#fff6d6";
let w = 0,
  h = 0;
function resize() {
  const d = Math.min(2, devicePixelRatio);
  w = canvas.clientWidth;
  h = canvas.clientHeight;
  canvas.width = w * d;
  canvas.height = h * d;
  c.scale(d, d);
}
resize();
addEventListener("resize", resize);
function paint(color: string, b = 0) {
  c.fillStyle = color;
  c.fill();
  if (b) {
    c.lineWidth = b;
    c.strokeStyle = ink;
    c.lineJoin = "round";
    c.stroke();
  }
}
function oval(
  x: number,
  y: number,
  a: number,
  b: number,
  color: string,
  line = 0,
) {
  c.beginPath();
  c.ellipse(x, y, a, b, 0, 0, 7);
  paint(color, line);
}
function poly(color: string, b: number, ...p: number[]) {
  c.beginPath();
  for (let i = 0; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]);
  c.closePath();
  paint(color, b);
}
function sprite(x: number, y: number, size: number, draw: () => void) {
  c.save();
  c.translate(x, y);
  c.scale(size, size);
  draw();
  c.restore();
}
function star() {
  const points = [];
  for (let i = 0; i < 10; i++) {
    const a = (i * Math.PI) / 5,
      r = i % 2 ? 0.52 : 1;
    points.push(Math.sin(a) * r, -Math.cos(a) * r);
  }
  poly("#ffcd28", 0.1, ...points);
  oval(-0.18, -0.21, 0.12, 0.16, cream);
}
function tako() {
  oval(0, 0, 1, 1, "#d87832", 0.075);
  oval(-0.04, -0.105, 0.94, 0.86, "#ffb84f");
  oval(-0.12, -0.17, 0.83, 0.72, "#ffcf71");
  c.beginPath();
  c.moveTo(-0.98, -0.27);
  c.bezierCurveTo(-0.86, -1.31, 0.82, -1.36, 0.99, -0.22);
  c.bezierCurveTo(0.87, 0.04, 0.66, -0.38, 0.59, -0.21);
  c.bezierCurveTo(0.48, 0.02, 0.39, -0.26, 0.23, -0.2);
  c.bezierCurveTo(-0.12, -0.04, -0.44, -0.41, -0.6, -0.19);
  c.bezierCurveTo(-0.8, 0.13, -0.92, -0.09, -0.98, -0.27);
  paint("#893628", 0.055);
  c.beginPath();
  c.moveTo(-0.81, -0.42);
  for (let i = 0; i < 4; i++) {
    const x = -0.76 + i * 0.39;
    c.quadraticCurveTo(x + 0.15, -1.12 + 0.05 * i, x + 0.23, -0.43);
    c.quadraticCurveTo(x + 0.31, -0.24, x + 0.39, -0.48);
  }
  c.lineWidth = 0.09;
  c.strokeStyle = cream;
  c.stroke();
  for (let i = 0; i < 13; i++) {
    const x = Math.sin(i * 21) * 0.64;
    sprite(x, -0.55 - 0.32 * Math.cos(i * 4) ** 2 + 0.5 * x * x, 0.12, () => {
      c.rotate(i);
      poly("#43804b", 0.15, -0.5, -0.3, 0.6, -0.3, 0.6, 0.3, -0.5, 0.3);
    });
  }
  for (const s of [-1, 1]) {
    oval(s * 0.4, 0.12, 0.087, 0.143, ink);
    oval(s * 0.4 - 0.02, 0.065, 0.029, 0.04, "white");
    oval(s * 0.61, 0.33, 0.145, 0.075, "#ff7962");
  }
  c.beginPath();
  c.arc(0, 0.27, 0.18, 0, Math.PI);
  paint("#f65348", 0.055);
}
function lighthouse() {
  oval(0, 0, 1.2, 0.23, "#407c84");
  oval(-0.47, -0.12, 0.57, 0.24, "#65ad62");
  poly(cream, 0.035, -0.24, -0.1, -0.13, -1.2, 0.13, -1.2, 0.24, -0.1);
  for (const y of [-0.48, -0.94]) {
    const a = 0.24 + y * 0.09;
    poly("#fa533d", 0, -a, y, a, y, a + 0.02, y + 0.21, -a - 0.02, y + 0.21);
  }
  poly("#ffda60", 0.05, -0.16, -1.15, 0.16, -1.15, 0.16, -1.43, -0.16, -1.43);
  poly("#e94736", 0.04, -0.25, -1.43, 0, -1.68, 0.25, -1.43);
}
export function draw(g: Run, menu: boolean, t: number) {
  const m = w / 2,
    H = h * (menu ? 0.5 : 0.26),
    unit = Math.min(w, h),
    width = Math.min(w * 0.57, h * 0.79);
  const sky = c.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, "#3baff5");
  sky.addColorStop(1, "#bdf7ff");
  c.fillStyle = sky;
  c.fillRect(0, 0, w, H);
  oval(0.81 * w, H * 0.52, unit * 0.095, unit * 0.095, "#fff6ac");
  for (let i = 0; i < 9; i++) {
    const x = ((i * 0.343 + t * 0.003) % 1) * w,
      y = H * (0.38 + 0.51 * Math.sin(i * 3.8) ** 2);
    for (let j = -2; j <= 2; j++)
      oval(
        x + j * unit * 0.047,
        y,
        unit * 0.064,
        unit * (0.072 - 0.026 * Math.abs(j)),
        "#ffffffd9",
      );
  }
  for (let i = 0; i < 19; i++)
    oval(
      (i * w) / 18,
      H,
      w * 0.09,
      unit * (0.02 + 0.075 * Math.sin(i * 13) ** 2),
      "#58b7bb",
    );
  c.fillStyle = "#12bccc";
  c.fillRect(0, H, w, h);
  for (let i = 0; i < 180; i++) {
    const a = (i * 0.618 + t * 0.025) % 1;
    c.fillStyle = i % 4 ? "#77e5dd" : "#faffdb";
    c.fillRect(
      w * ((i * 0.371 + t * 0.015) % 1),
      H + a * a * (h - H),
      unit * (0.008 + a * 0.07),
      1 + a * 3,
    );
  }
  sprite(0.13 * w, H + 0.04 * unit, unit * 0.15, lighthouse);
  sprite(0.86 * w, H + 0.085 * unit, unit * 0.1, () => {
    poly("#255277", 0, -0.57, 0, 0.6, 0, 0.36, 0.19, -0.39, 0.19);
    poly(cream, 0, -0.04, -0.98, -0.04, -0.05, -0.48, -0.05);
    poly("#ff6f4d", 0, 0.02, -0.75, 0.02, -0.05, 0.48, -0.05);
  });
  const y = (a: number) => H + a * (h - H);
  const s = (a: number) => width * (0.07 + a);
  poly("#97553b", 0, m - s(0), H, m + s(0), H, m + s(1), h, m - s(1), h);
  for (let i = 45; i >= 0; i--) {
    const z = i * 2 - (g.distance % 2);
    const a = 10 / (10 + z),
      b = 10 / (12 + z);
    poly(
      (i + Math.floor(g.distance / 2)) % 2 ? "#edaa62" : "#ffc477",
      0,
      m - s(a),
      y(a),
      m + s(a),
      y(a),
      m + s(b),
      y(b) + 1,
      m - s(b),
      y(b) + 1,
    );
    for (const side of [-1, 1]) {
      const x = m + s(a) * side;
      oval(
        x - side * s(a) * 0.14,
        y(a) - 3,
        s(a) * 0.012,
        s(a) * 0.005,
        "#a26140",
      );
      if ((i + Math.floor(g.distance / 2)) % 3 === 0) {
        sprite(x, y(a), s(a) * 0.083, () => {
          poly("#a65836", 0.07, -0.55, 0, -0.55, -3, 0.55, -3, 0.55, 0);
          oval(0, -3, 0.55, 0.21, "#ffc079", 0.06);
          for (let k = 0; k < 2; k++)
            oval(0, -2 + k * 0.42, 0.61, 0.29, cream, 0.06);
        });
      }
    }
  }
  if (!menu)
    for (const d of [...g.drops].reverse()) {
      const a = 10 / (10 / 0.74 + d.z - g.distance);
      sprite(m + d.x * s(a), y(a), s(a) * 0.14, () => {
        oval(0, 0, 1, 0.25, "#61202b55");
        c.translate(0, -1);
        if (d.type === "cone") {
          poly(
            "#ff4731",
            0.11,
            -0.9,
            0.84,
            -0.13,
            -1.15,
            0.13,
            -1.15,
            0.9,
            0.84,
          );
          poly(cream, 0, -0.34, -0.55, 0.34, -0.55, 0.51, -0.1, -0.51, -0.1);
          poly("#f45229", 0.1, -1, 0.64, 1, 0.64, 1, 1, -1, 1);
        } else if (d.type === "star") star();
        else {
          c.fillStyle = "#e62b50";
          c.font = "bold 2px sans-serif";
          c.fillText("♥", -0.85, 0.65);
        }
      });
    }
  const r = menu ? unit * 0.108 : s(0.74) * 0.15,
    x = m + g.x * s(0.74),
    base = menu ? h * 0.735 : y(0.74);
  oval(x, base, r * 1.07, r * 0.23, "#67263866");
  sprite(
    x,
    base - r + Math.sin(menu ? t * 3 : g.distance) * r * 0.05,
    r,
    () => {
      if (g.boost) oval(0, 0, 1.26, 1.26, "#ffef4e", 0.07);
      if (g.shield && Math.floor(t * 10) % 2) c.globalAlpha = 0.48;
      c.rotate(Math.sin(menu ? t * 2 : g.distance * 0.6) * 0.14 + g.x * 0.28);
      tako();
    },
  );
  if (menu)
    for (const k of [-1, 1])
      sprite(m + k * r * 1.48, base - r * (1.1 + k * 0.28), r * 0.24, star);
}
