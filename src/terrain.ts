// Expressway centerline in the moving camera's tangent frame.
const bend = (d: number) => 12 * Math.cos(d / 23) + 4 * Math.sin(d / 16);
const tangent = (d: number) =>
  (-12 / 23) * Math.sin(d / 23) + 0.25 * Math.cos(d / 16);
export function offset(distance: number, ahead: number) {
  return bend(distance + ahead) - bend(distance) - ahead * tangent(distance);
}
export function turn(distance: number, ahead: number) {
  return tangent(distance + ahead) - tangent(distance);
}
