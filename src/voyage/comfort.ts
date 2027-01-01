import { clamp, nearAngle, type Craft } from './steer';

// Radians per second, independent of the frame rate and of the booster.
const horizontal = 0.63;
const vertical = 0.34;

// A short launch ramp, constant pan, then a soft stop. Leave time for
// the follow filter to settle before the destination labels appear.
export function cameraTime(from: { yaw: number; pitch: number }, to: { yaw: number; pitch: number }) {
  const yaw = Math.abs(nearAngle(from.yaw, to.yaw) - from.yaw);
  return 1.3 * Math.max(yaw / horizontal, Math.abs(to.pitch - from.pitch) / vertical);
}

export function pan(t: number) {
  const a = clamp(t, 0, 1);
  if (a < 0.2) return a * a / 0.32;
  if (a > 0.8) return 1 - (1 - a) ** 2 / 0.32;
  return (a - 0.1) / 0.8;
}

// Follow the shortest arc even when headings wrap across −π / π. Limit the
// actual angle per frame, including the transition from a curve into a station.
export function steady(c: Craft, yaw: number, pitch: number, dt: number) {
  const delta = nearAngle(c.yaw, yaw) - c.yaw;
  const weight = 1 - Math.exp(-4.8 * dt);
  c.yaw += clamp(delta * weight, -dt * horizontal, dt * horizontal);
  c.pitch += clamp((pitch - c.pitch) * weight, -dt * vertical, dt * vertical);
  c.turn += (clamp(delta * 2, -0.65, 0.65) - c.turn) * weight;
  c.bank += (-c.turn * 0.038 - c.bank) * weight;
}
