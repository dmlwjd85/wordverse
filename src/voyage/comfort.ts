import { clamp, nearAngle, type Craft } from './steer';

// Follow the shortest arc even when headings wrap across −π / π. Limit the
// actual angle per frame, including the transition from a curve into a station.
export function steady(c: Craft, yaw: number, pitch: number, dt: number) {
  const delta = nearAngle(c.yaw, yaw) - c.yaw;
  const weight = 1 - Math.exp(-4.8 * dt);
  c.yaw += clamp(delta * weight, -dt * 0.89, dt * 0.89);
  c.pitch += clamp((pitch - c.pitch) * weight, -dt * 0.48, dt * 0.48);
  c.turn += (clamp(delta * 2, -0.65, 0.65) - c.turn) * weight;
  c.bank += (-c.turn * 0.038 - c.bank) * weight;
}
