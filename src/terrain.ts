// Expressway centerline in the moving camera's tangent frame.
// Stretch bends along the road while preserving their turning angles.
const stretch = 1.85;
const bend = (d: number) =>
  stretch *
  (12 * Math.cos(d / (23 * stretch)) + 4 * Math.sin(d / (16 * stretch)));
const tangent = (d: number) =>
  (-12 / 23) * Math.sin(d / (23 * stretch)) +
  0.25 * Math.cos(d / (16 * stretch));

export const tileLength = 12;
export function asphaltOffset(distance: number) {
  // Plane UV increases toward the horizon. For a fixed point on the road,
  // distance + ahead stays constant as the player advances.
  return (distance % tileLength) / tileLength;
}

export function offset(distance: number, ahead: number) {
  return bend(distance + ahead) - bend(distance) - ahead * tangent(distance);
}
export function turn(distance: number, ahead: number) {
  return tangent(distance + ahead) - tangent(distance);
}
