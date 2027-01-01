// A tour spans as many eight-stop rides as the child needs. A booked
// destination is not a visit until the ship has actually docked there.
export type Tour = { round: number; seen: string };
export function readTour(raw: unknown): Tour {
  const { round, seen } = (raw ?? {}) as Partial<Tour>;
  return {
    round: typeof round === 'number' && Number.isSafeInteger(round) && round > 0 ? round : 0,
    seen: typeof seen === 'string' ? [...new Set(seen.replace(/[^가-힣]/g, ''))].sort().slice(0, 600).join('') : '',
  };
}
export function combineTours(a: Tour, b: Tour): Tour {
  if (a.round !== b.round) return a.round > b.round ? a : b;
  return readTour({ round: a.round, seen: a.seen + b.seen });
}
export function visit(tour: Tour, char: string): Tour {
  return tour.seen.includes(char) ? tour : readTour({ round: tour.round, seen: tour.seen + char });
}

export function nextPort(tour: Tour, ports: { char: string; far: number }[], from: string | undefined,
  links: string[], dice = Math.random()) {
  const open = ports.filter(p => p.char !== from && !tour.seen.includes(p.char));
  const adjacent = open.filter(p => links.includes(p.char));
  // Prefer a discovered word. When a branch ends, vary the short transfer
  // rather than always starting the same chain of neighbouring planets.
  const pool = adjacent.length ? adjacent : open.sort((a,b) => a.far - b.far).slice(0,6);
  return pool[Math.floor(dice * pool.length)]?.char;
}
