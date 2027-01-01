import { afterEach, describe, expect, it, vi } from 'vitest';
import { Batch, FIELDS, packSprites, type Eye, type Scene } from './screen';
import { FlightPace } from './flightPace';
import { WorldSurface, type WorldJob, type WorldReply } from './worldSurface';

afterEach(() => vi.unstubAllGlobals());

describe('우주 배경과 조작 분리', () => {
  it('preserves every sprite field, all four corners and glow order without uploading spare slots', () => {
    const solid = new Batch(5200),
      light = new Batch(900);
    solid.count = 2;
    light.count = 1;
    for (let n = 0; n < 2 * FIELDS; n++) solid.data[n] = n + 1;
    for (let n = 0; n < FIELDS; n++) light.data[n] = n + 1 + 2 * FIELDS;
    const out = new Float32Array(4 * 4 * FIELDS).fill(-1);
    expect(packSprites(out, solid, light)).toBe(3 * 4 * FIELDS);
    for (let i = 0; i < 3; i++)
      for (let j = 0; j < 4; j++) {
        const start = (4 * i + j) * FIELDS;
        expect([...out.subarray(start, start + FIELDS)]).toEqual(
          Array.from({ length: FIELDS }, (_, k) => i * FIELDS + k + 1),
        );
      }
    expect(out[12 * FIELDS]).toBe(-1);
    solid.count = 0;
    expect(packSprites(out, solid, light)).toBe(4 * FIELDS);
    expect(out[0]).toBe(2 * FIELDS + 1);
    light.count = 0;
    expect(packSprites(out, solid, light)).toBe(0);
  });

  it('sends only the newest scene after a slow draw, leaving the full map in the foreground', async () => {
    const sent: Extract<WorldJob, { type: 'frame' }>[] = [];
    let reply: (message: WorldReply) => void;
    vi.stubGlobal('window', globalThis);
    vi.stubGlobal('document', { hidden: false });
    vi.stubGlobal('createImageBitmap', vi.fn());
    vi.stubGlobal(
      'Worker',
      class {
        onmessage?: (event: { data: WorldReply }) => void;
        postMessage(job: WorldJob) {
          if (job.type === 'init') {
            reply = (data) => this.onmessage?.({ data });
            reply({ type: 'ready' });
          }
          if (job.type === 'frame') sent.push(structuredClone(job, { transfer: [job.sprites.buffer] }));
        }
      },
    );
    const canvas = { transferControlToOffscreen: () => ({}) } as unknown as HTMLCanvasElement;
    const world = new WorldSurface(canvas, true, vi.fn(), vi.fn());
    world.frameTable([], 1);
    await world.start();
    const pose: Eye = { pos: [0, 0, 0], right: [1, 0, 0], up: [0, 1, 0], forward: [0, 0, 1], fov: 1 };
    const frame = (n: number) => {
      pose.pos[0] = n;
      world.solid.count = 460;
      world.glow.count = 1;
      world.solid.data[459 * FIELDS] = n;
      world.glow.data[0] = 100 + n;
      return world.render(pose, n, {} as Scene, [0, 0, 0]);
    };
    world.resize(780, 1688, 0.5);
    expect(frame(0)).toBe(true);
    expect(world.busy).toBe(true);
    for (let i = 1; i <= 8; i++) expect(frame(i)).toBe(false);
    expect(sent).toHaveLength(1);
    expect(sent[0].eye.pos[0]).toBe(0);
    world.resize(1688, 780, 0.5);
    reply!({ type: 'painted', sprites: sent[0].sprites });
    expect(world.busy).toBe(false);
    expect(frame(9)).toBe(true);
    expect(sent).toHaveLength(2);
    expect(sent[1]).toMatchObject({ width: 1688, height: 780, time: 9, solid: 460, glow: 1 });
    expect(sent[1].sprites[459 * FIELDS]).toBe(9);
    expect(sent[1].sprites[460 * FIELDS]).toBe(109);
  });

  it('reserves time for a late input, then returns to normal cadence without dropping a game step', () => {
    const pace = new FlightPace(true);
    pace.inputDelay(78);
    expect([0, 16, 32, 48].map((ms) => pace.drawWorld(ms, true))).toEqual([true, false, false, true]);
    expect(pace.drawWorld(64, false)).toBe(true);
    for (let i = 0; i < 51; i++) pace.sample(16, true);
    expect(pace.drawWorld(900, true)).toBe(true);
    expect(pace.drawWorld(916, true)).toBe(true);
    expect(pace.scale).toBe(0.5);
  });

  it('leaves time for composition when the worker is ready but input is backing up', () => {
    const pace = new FlightPace(true);
    for (let i = 0; i < 6; i++) pace.sample(30, true, 28);
    expect([0, 17, 34, 51, 68].map((ms) => pace.drawWorld(ms, true))).toEqual([true, false, false, false, true]);
    expect(pace.drawWorld(75, false)).toBe(true);
    expect(pace.scale).toBe(0.5);
  });

  it('gives the pilot priority under graphics pressure without shrinking the pixel grid', () => {
    const p = new FlightPace(true);
    for (let i = 0; i < 9; i++) p.sample(16, true, 33);
    expect([0, 16, 32, 48].map((t) => p.drawWorld(t, true))).toEqual([true, false, false, true]);
    expect(p.scale).toBe(0.5);
    expect(p.drawWorld(64, false)).toBe(true);
    expect(p.drawWorld(80, true)).toBe(true);
    p.resetWorld();
    expect(p.drawWorld(96, true)).toBe(true);
    for (let i = 0; i < 45; i++) p.sample(16, true, 12);
    expect(p.drawWorld(112, true)).toBe(true);
    expect(p.scale).toBe(0.5);
  });
});
