// 우주를 나는 작은 돛단배의 움직임과 길. 순수 계산만 한다.
export type Vec = [number, number, number];
export type Craft = {
  pos: Vec;
  vel: Vec;
  yaw: number;
  pitch: number;
  turn: number;
  tilt: number;
  bank: number;
};
/** x, y는 화면 가운데에서 손가락까지(-1..1). ahead 앞뒤, rise 위아래, side 좌우 돌기. */
export type Input = {
  x: number;
  y: number;
  hold: boolean;
  ahead: number;
  rise: number;
  side: number;
};
export const still = (): Input => ({ x: 0, y: 0, hold: false, ahead: 0, rise: 0, side: 0 });
export const newCraft = (pos: Vec, yaw = 0, pitch = 0): Craft => ({
  pos: [...pos],
  vel: [0, 0, 0],
  yaw,
  pitch,
  turn: 0,
  tilt: 0,
  bank: 0,
});
export const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
export const damp = (from: number, to: number, rate: number, dt: number) =>
  from + (to - from) * (1 - Math.exp(-rate * dt));
export const smooth = (t: number) => {
  const u = clamp(t, 0, 1);
  return u * u * u * (u * (u * 6 - 15) + 10);
};
export const minus = (a: Vec, b: Vec): Vec => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const plus = (a: Vec, b: Vec, k = 1): Vec => [
  a[0] + b[0] * k,
  a[1] + b[1] * k,
  a[2] + b[2] * k,
];
export const dot = (a: Vec, b: Vec) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const size = (a: Vec) => Math.hypot(a[0], a[1], a[2]);
export const unit = (a: Vec): Vec => {
  const l = size(a);
  return l < 1e-6 ? [0, 0, -1] : [a[0] / l, a[1] / l, a[2] / l];
};
export const cross = (a: Vec, b: Vec): Vec => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
export const facing = (yaw: number, pitch: number): Vec => [
  Math.sin(yaw) * Math.cos(pitch),
  Math.sin(pitch),
  -Math.cos(yaw) * Math.cos(pitch),
];
export function angles(dir: Vec) {
  const [x, y, z] = unit(dir);
  return { yaw: Math.atan2(x, -z), pitch: Math.asin(clamp(y, -1, 1)) };
}
/** to를 한 바퀴씩 옮겨 from에서 가장 짧게 도는 각도로 만든다. */
export const nearAngle = (from: number, to: number) =>
  to + Math.round((from - to) / (Math.PI * 2)) * Math.PI * 2;

export const pitchLimit = 1.2;
export const cruise = 24;

// Neutral still coasts. Counter-steering sheds the previous turn first;
// the camera's angular speed and roll limits remain independent.
export function steerTurn(previous: number, request: number, dt: number) {
  if (!request) return damp(previous, 0, 4.5, dt);
  const from = request * previous < 0 ? damp(previous, 0, 42, dt) : previous;
  return damp(from, request, 10, dt);
}

/** 한 장면만큼 움직인다. 우주 끝에서 더 나가려 하면 그 정도(0..1)를 돌려준다. */
export function step(craft: Craft, input: Input, delta: number, limit: number, power = { speed: 1, turn: 1 }, manual = false, corridor = 1) {
  const dt = clamp(delta, 0, 0.05);
  const thrust = input.hold ? 1 : input.ahead < 0 ? input.ahead * 0.7 : input.ahead;
  const requested = ((input.hold ? input.x * 1.15 : 0) + input.side * 0.95) * power.turn;
  craft.turn = manual ? steerTurn(craft.turn, requested, dt) : damp(craft.turn, requested, 4.5, dt);
  craft.tilt = damp(craft.tilt, input.hold ? input.y * 0.85 * power.turn : 0, 4.5, dt);
  const originalYaw = craft.yaw, originalPitch = craft.pitch;
  craft.yaw += clamp(craft.turn,-1.1,1.1) * dt;
  craft.pitch = clamp(craft.pitch + craft.tilt * dt, -pitchLimit, pitchLimit);
  // 단추로 날 때는 고개를 천천히 바로 세워 위아래를 헷갈리지 않게 한다.
  if (!input.hold && (input.rise || input.ahead)) craft.pitch = damp(craft.pitch, 0, 0.7, dt);
  craft.bank = clamp(damp(craft.bank, -craft.turn * 0.038, 3, dt), -0.055, 0.055);

  const goal = plus([0, input.rise * 20 * power.speed, 0], facing(craft.yaw, craft.pitch), thrust * cruise * power.speed * (thrust > 0 ? corridor : 1));
  const rate = thrust || input.rise ? 2.6 : 1.5;
  for (let i = 0; i < 3; i++) craft.vel[i] = damp(craft.vel[i], goal[i], rate, dt);

  let pushing = 0;
  const far = size(craft.pos);
  if (far > limit * 0.88) {
    const edge = clamp((far - limit * 0.88) / (limit * 0.12), 0, 1);
    const away = unit(craft.pos);
    const out = dot(craft.vel, away);
    if (out > 0) craft.vel = plus(craft.vel, away, -out * edge);
    if (out > 0.5) pushing = edge;
    // 별바람이 뱃머리를 안쪽으로 살며시 돌려 준다. 빈 어둠을 보며 멈춰 서지 않는다.
    if (edge > 0 && dot(facing(craft.yaw, craft.pitch), away) > -0.35) {
      const home = angles([-away[0], -away[1], -away[2]]);
      const rate = 1.5 * edge;
      craft.yaw = damp(craft.yaw, nearAngle(craft.yaw, home.yaw), rate, dt);
      craft.pitch = damp(craft.pitch, home.pitch, rate, dt);
    }
  }
  // Preserve the steering response and mini-game control curve. In free
  // flight limit the amount of scenery that can sweep across the screen.
  const yawStep = (manual ? 0.76 : 1.1) * dt;
  const pitchStep = (manual ? 0.44 : 0.65) * dt;
  craft.yaw = originalYaw + clamp(craft.yaw - originalYaw, -yawStep, yawStep);
  craft.pitch = originalPitch + clamp(craft.pitch - originalPitch, -pitchStep, pitchStep);
  craft.pos = plus(craft.pos, craft.vel, dt);
  const now = size(craft.pos);
  if (now > limit) craft.pos = plus([0, 0, 0], craft.pos, limit / now);
  return pushing;
}

export type Route = { from: Vec; a: Vec; b: Vec; to: Vec; span: number };
export function at(r: Route, t: number): Vec {
  const u = 1 - t;
  const k = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t];
  return [0, 1, 2].map((i) => r.from[i] * k[0] + r.a[i] * k[1] + r.b[i] * k[2] + r.to[i] * k[3]) as Vec;
}
export function along(r: Route, t: number): Vec {
  const h = 0.004;
  const d = minus(at(r, Math.min(1, t + h)), at(r, Math.max(0, t - h)));
  return size(d) < 1e-6 ? unit(minus(r.to, r.from)) : unit(d);
}
/** 떠나는 방향과 도착하는 방향을 살린 부드러운 길. */
export function bend(from: Vec, to: Vec, heading: Vec, landing: Vec, seed: number): Route {
  const line = minus(to, from);
  const d = size(line);
  const flat = cross(line, [0, 1, 0]);
  const across: Vec = size(flat) < 1e-6 ? [1, 0, 0] : unit(flat);
  const sway = plus([0, d * 0.07, 0], across, d * 0.1 * (seed % 2 ? -1 : 1));
  const route: Route = {
    from: [...from],
    a: plus(plus(from, unit(heading), d * 0.34), sway),
    b: plus(plus(to, unit(landing), -d * 0.34), sway),
    to: [...to],
    span: 0,
  };
  let last = from;
  for (let i = 1; i <= 32; i++) {
    const p = at(route, i / 32);
    route.span += size(minus(p, last));
    last = p;
  }
  return route;
}
/** 여행에 걸리는 초. 흘러가기는 두 배쯤 느긋하다. */
export const tripTime = (span: number, slow = false) =>
  clamp(1.7 + span * 0.021, 2.6, 5) * (slow ? 2.1 : 1);

/** First point where this frame's flight segment touches a planet.
 * A boosted ship can cross the surface even if both endpoints are outside. */
export function contactFraction(gap: Vec, delta: Vec, radius: number) {
  const outside = dot(gap, gap) - radius * radius;
  if (outside <= 0) return 0;
  const inward = -dot(gap, delta);
  if (inward <= 0) return;
  const disc = inward * inward - dot(delta, delta) * outside;
  if (disc < 0) return;
  const hit = outside / (inward + Math.sqrt(disc));
  return hit <= 1 ? hit : undefined;
}
