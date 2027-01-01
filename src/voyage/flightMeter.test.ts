import { afterEach, expect, it, vi } from 'vitest';
import { FlightMeter } from './flightMeter';

afterEach(() => vi.unstubAllGlobals());

it('pairs the worst full latency with its own delivery delay and retires it after 120 fresh samples', () => {
  let now = 1000;
  vi.stubGlobal('performance', { now: () => now });
  const label = { textContent: '', setAttribute: vi.fn() };
  vi.stubGlobal('document', { createElement: () => label, addEventListener: vi.fn() });
  const meter = new FlightMeter({ append: vi.fn(), addEventListener: vi.fn() } as unknown as HTMLElement);
  const input = (wait: number, rest: number) => {
    now += 200;
    meter.input({ timeStamp: now - wait } as PointerEvent);
    meter.input({ timeStamp: now } as PointerEvent);
    meter.startFrame(16);
    now += rest;
    meter.startFrame(rest);
  };
  input(112, 15);
  input(91, 87);
  for (let i = 0; i < 9; i++) input(12, 20);
  expect(label.textContent).toContain('최대 178ms');
  expect(label.textContent).toContain('입력 대기 91ms · 이후 87ms');
  for (let i = 0; i < 120; i++) input(12, 20);
  expect(label.textContent).toContain('최대 32ms');
  expect(label.textContent).not.toContain('입력 대기');
  meter.reset();
  now += 250;
  meter.startFrame(16);
  expect(label.textContent).not.toContain('최대');
});
it('counts accepted world frames separately from the control loop', () => {
  let now = 0;
  vi.stubGlobal('performance', { now: () => now });
  const label = { textContent: '', setAttribute: vi.fn() };
  vi.stubGlobal('document', { createElement: () => label, addEventListener: vi.fn() });
  const meter = new FlightMeter({ append: vi.fn(), addEventListener: vi.fn() } as unknown as HTMLElement);
  for (let i = 0; i < 38; i++) {
    now += 20;
    if (i % 2 === 0) meter.worldFrame();
    meter.startFrame(20);
  }
  expect(label.textContent).toContain('조종 50 FPS · 배경 25 FPS');
});
