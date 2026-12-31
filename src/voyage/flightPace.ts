// The depth buffer and 3D image can shrink independently of the map, the HUD
// and tap targets. Sample actual foreground frame intervals, not simulation dt.
const levels = [1, 0.75, 0.5, 0.375, 0.25, 0.2];
export class FlightPace {
  private level: number;
  private slow = 0;
  private fast = 0;
  private settle = 0;
  private recovery = 1600;
  constructor(touch: boolean) {
    // Start a phone at one sample per CSS pixel while the scene warms up.
    this.level = touch ? 2 : 0;
  }
  get scale() {
    return levels[this.level];
  }
  get sparse() {
    return this.level >= 3;
  }

  sample(ms: number) {
    if (ms <= 0 || ms > 1000) {
      this.fast = this.slow = 0;
      return;
    }
    if (this.settle > 0) {
      this.settle--;
      return;
    }
    this.slow = ms >= 35 ? this.slow + (ms >= 65 ? 2 : 1) : Math.max(0, this.slow - 1);
    this.fast = ms < 21 ? this.fast + ms : Math.max(0, this.fast - 140);
    if (this.slow >= 4 && this.level < levels.length - 1) {
      this.level = Math.min(levels.length - 1, this.level + (ms >= 65 ? 2 : 1));
      this.recovery = 5000;
    } else if (this.level && this.fast >= this.recovery) {
      this.level--;
    } else return;
    // Ignore the two frames already queued at the previous size.
    this.settle = 2;
    this.fast = this.slow = 0;
  }
}

export function rasterSize(width: number, height: number, scale: number) {
  // Limit oversized tablet and desktop allocations at startup too.
  const ratio = Math.min(scale, Math.sqrt(3600000 / (width * height)));
  return [Math.max(1, Math.round(width * ratio)), Math.max(1, Math.round(height * ratio))];
}

/** Viewport pixels differ from game CSS pixels on short landscape screens.
 * Coordinate conversion must not depend on the adaptive drawing buffer. */
export function toMap(x: number, y: number, box: { width: number; height: number }, dots: number[]) {
  return [(x * dots[0]) / Math.max(1, box.width), (y * dots[1]) / Math.max(1, box.height)];
}
