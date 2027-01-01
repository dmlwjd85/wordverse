// A lane belongs to the word, not to the direction the pilot is facing.
// 수상 and 상수 are independent, even when the same two planets are awake.
export type Roads = Record<string, number>;
export const maxTrips = 9999;
export const roadLevel = (n: number) => Math.min(5, n);
export const roadTitles = ['첫 비행', '길등', '빛길', '꽃길', '별빛길', '황금 고속도로'];
export function readRoads(raw: unknown): Roads {
  const out: Roads = {};
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
  for (const word of Object.keys(raw).sort().slice(0, 1200)) {
    const n = (raw as Roads)[word];
    if (/^[가-힣]{2}$/.test(word) && Number.isFinite(n) && n >= 1) out[word] = Math.min(maxTrips, Math.floor(n));
  }
  return out;
}

export function mergeRoads(mine: Roads, base: Roads, theirs: Roads) {
  const out = { ...theirs };
  for (const [word, count] of Object.entries(mine)) {
    const old = base[word] ?? 0;
    out[word] = Math.max(old, out[word] ?? 0) + Math.max(0, count - old);
  }
  return out;
}

// Require a run through the middle, in order. Briefly losing the lock at
// a junction is OK, but parking, switching modes and teleporting aren't.
export class Crossing {
  lane = -1;
  private reverse = false;
  private best = 0;
  private lost = 0;
  reset() { this.lane = -1; this.lost = 0; }
  advance(lane: number, fraction: number, dt: number) {
    if (this.lane !== -1 && this.lane !== lane) {
      this.lost += dt;
      if (this.lost < .4) return false;
      this.reset();
    }
    if (lane < 0) return false;
    this.lost = 0;
    if (this.lane < 0) {
      if (fraction > .18 && fraction < .82) return false;
      this.lane = lane;
      this.reverse = fraction > .5;
      this.best = this.reverse ? 1 - fraction : fraction;
      return false;
    }
    const p = this.reverse ? 1 - fraction : fraction;
    if (p < this.best - .19 || p > this.best + .32) { this.reset(); return false; }
    this.best = Math.max(this.best, p);
    if (p < .88) return false;
    this.reset();
    return true;
  }
}
