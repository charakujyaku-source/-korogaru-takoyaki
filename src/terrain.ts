export const period = 192;
const k = (Math.PI * 2) / period;
export function height(d: number) {
  return -3.9 * Math.sin(2 * k * d) - 2.2 * Math.sin(k * d);
}
export function grade(d: number) {
  return -7.8 * k * Math.cos(2 * k * d) - 2.2 * k * Math.cos(k * d);
}
