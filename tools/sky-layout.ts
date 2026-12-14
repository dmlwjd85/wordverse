import { words } from '../src/words.ts';
export function skyLayout() {
  const rand = (seed: number) => () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const letters = [...new Set(words.flatMap((w) => [w[0][0], w[0][1]]))];
  const index = new Map(letters.map((s, i) => [s, i]));
  const links = [...new Set(words.map((w) => w[0]))].map((w) => [index.get(w[0])!, index.get(w[1])!]);
  function cluster() {
    const rnd = rand(7822),
      v = letters.map(() => ({ x: rnd() * 2 - 1, y: rnd() * 2 - 1, z: rnd() * 2 - 1 }));
    for (let t = 0; t < 230; t++) {
      const f = v.map((p) => ({ x: -p.x * 0.14, y: -p.y * 0.14, z: -p.z * 0.14 }));
      function spring(i: number, j: number, join = false) {
        const a = v[i],
          b = v[j],
          x = a.x - b.x,
          y = a.y - b.y,
          z = a.z - b.z;
        const d = Math.hypot(x, y, z) + 0.01;
        const k = join ? ((0.25 - d) / d) * 0.65 : 0.019 / (d * d * d);
        f[i].x += x * k;
        f[i].y += y * k;
        f[i].z += z * k;
        f[j].x -= x * k;
        f[j].y -= y * k;
        f[j].z -= z * k;
      }
      v.forEach((_, i) => {
        for (let j = 0; j < i; j++) spring(i, j);
      });
      links.forEach(([a, b]) => spring(a, b, true));
      v.forEach((p, i) => {
        // A hub with many springs can overshoot and flatten the whole cloud.
        const dt = Math.min(0.05, 0.09 / Math.hypot(f[i].x, f[i].y, f[i].z));
        p.x += f[i].x * dt;
        p.y += f[i].y * dt;
        p.z += f[i].z * dt;
      });
    }
    const far = Math.max(...v.map((p) => Math.hypot(p.x, p.y, p.z)));
    return v.map((p) => ({ x: p.x / far, y: p.y / far, z: p.z / far }));
  }
  return { letters, links, cloud: cluster().map((p) => [p.x, p.y, p.z].map((n) => Number(n.toFixed(5)))) };
}
