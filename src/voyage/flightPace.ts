// The depth buffer and 3D image can shrink independently of the map, the HUD
// and tap targets. Sample actual foreground frame intervals, not simulation dt.
const levels = [1, 0.75, 0.5, 0.375, 0.25, 0.2];
export class FlightPace {
  private level: number;
  private slow = 0;
  private fast = 0;
  private settle = 0;
  private recovery = 1600;
  private pressure = 0;
  private renderedPilot = false;
  private worldAt = -Infinity;
  private deferred = false;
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

  /** Defer only the background, never the first frame with a separate pilot,
   * two consecutive frames, a resize, or another mode's scene. */
  drawWorld(now: number, pilot: boolean) {
    const skip =
      pilot &&
      this.renderedPilot &&
      !this.deferred &&
      this.pressure >= 3 &&
      now - this.worldAt < (this.level >= 4 ? 65 : 28);
    this.deferred = skip;
    this.renderedPilot = pilot;
    if (!skip) this.worldAt = now;
    return !skip;
  }

  resetWorld() {
    this.renderedPilot = this.deferred = false;
  }

  sample(ms: number, steering = false) {
    if (ms <= 0 || ms > 1000) {
      this.fast = this.slow = this.pressure = 0;
      this.resetWorld();
      return;
    }
    // Leave a little headroom for input before dropping another quality level.
    this.pressure = Math.max(0, Math.min(8, this.pressure + (ms >= 26 ? 1 : -ms / 350)));
    if (this.settle > 0) {
      this.settle--;
      return;
    }
    this.slow = ms >= 32 ? Math.min(4, this.slow + (ms >= 65 ? 2 : 1)) : Math.max(0, this.slow - 1);
    this.fast = ms < 21 ? this.fast + ms : Math.max(0, this.fast - 140);
    if (this.slow >= 4 && this.level < levels.length - 1) {
      this.level = Math.min(levels.length - 1, this.level + (ms >= 65 ? 2 : 1));
      this.recovery = 3200;
    } else if (this.level && !steering && this.pressure < 1 && this.fast >= this.recovery) {
      // Never reallocate a larger depth buffer mid-gesture. Recover faster
      // after a sustained stretch of smooth frames at the new resolution.
      this.level--;
      this.recovery = 2500;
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
