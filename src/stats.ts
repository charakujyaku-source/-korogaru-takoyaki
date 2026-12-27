export class TakoyakiStats {
  size = 1;
  octopus = 0;
  status = "純粋なたこ焼き";
  private water = 0;

  get moisture() {
    return this.water;
  }

  set moisture(value: number) {
    this.water = Math.max(-100, Math.min(100, Math.round(value)));
  }
}

// Reference values for drawing the bars, not gameplay limits.
export const gaugeScale = { size: 2, octopus: 10 };

export function moistureBar(value: number) {
  return { left: 50 + Math.min(value, 0) / 2, width: Math.abs(value) / 2 };
}
