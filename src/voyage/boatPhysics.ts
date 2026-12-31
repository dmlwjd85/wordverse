// Side view. Each identical parcel sits at -1, 0 or +1. This is a small-angle
// toy model, with constant waterplane area, calm water and wind from astern.
export type Slot = -1 | 0 | 1;
export type Cargo = { loads: Slot[]; sail: boolean; wind: number };
export const capacity = 5;
export function floating({ loads, sail, wind }: Cargo) {
  const moment = loads.reduce<number>((n, x) => n + x, 0);
  const draft = 2 + loads.length * 1.6;
  const slope = Math.max(-0.135, Math.min(0.135, moment * 0.061));
  // A bare hull catches a little wind too. Passive motion fades with drag.
  const speed = Math.min(2, Math.max(0, wind)) * (sail ? 15 : 2);
  return { draft, slope, speed };
}
