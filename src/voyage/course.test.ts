import { describe, expect, it } from 'vitest';
import { newBook, mergeBook, readBook, writeBook } from './book';
import { capacity, readCourses, landscape, location, connection, script } from './course';
import { FlightPace } from './flightPace';
import { WorldSurface } from './worldSurface';

describe('내 코스', () => {
  const c = {
    title: '깊은 바다',
    stops: [
      { key: 'star:수水', line: '물속에서 편지를 주웠어!' },
      { key: 'item:boat', line: '돛을 펴자.', land: 'river' as const },
    ],
  };
  it('links a pair only for the matching word senses and follows an explicit background override', () => {
    const station = { name: '위 상', key: 'star:상上', land: 'grass' as const, art: '', color: '', char: '상' };
    expect(connection('star:수水', station)?.[0]).toBe('river');
    expect(connection('star:수數', station)).toBeUndefined();
    expect(script(station, 'river', 1, 2, 'star:수水')).toContain('수상');
    expect(script(station, 'snow', 1, 2, 'star:수水')).not.toContain('수상');
  });
  it('retains the meaning and custom backdrop of each stop in order', () => {
    const b = readBook({ courses: [c] });
    expect(readBook(writeBook(b, 'night')).courses).toEqual([c, null, null]);
    expect(landscape('water', '물')).toBe('sea');
    expect(location('boat', '종이배')).toBe('river');
    expect(location('park', '전동 관람차')).toBe('park');
    expect(location('train', '수중 열차')).toBe('sea');
  });
  it('bounds stored courses and rejects invalid keys and unknown scenery', () => {
    expect(readCourses([{ stops: [{ key: 0 }, { key: '__proto__' }, null] }])).toEqual([null, null, null]);
    const slot = readCourses([
      {
        title: '가'.repeat(90),
        stops: Array(20).fill({ key: 'star:중中', line: '글'.repeat(60), land: 'toString' }),
      },
    ])[0]!;
    expect(slot.title).toHaveLength(20);
    expect(slot.stops).toHaveLength(capacity);
    expect(slot.stops[0]).toEqual({ key: 'star:중中', line: '글'.repeat(54) });
  });
  it('merges independent slots and preserves the rest of the child record', () => {
    const a = newBook(),
      b = newBook();
    a.courses[2] = c;
    b.courses[0] = c;
    b.subsea = 4;
    b.candies = 250;
    const merged = mergeBook(a, newBook(), b);
    expect(merged.courses).toEqual([c, null, c]);
    expect(merged.subsea).toBe(4);
    expect(merged.candies).toBe(250);
    expect(mergeBook(readBook({ ...merged, courses: [null, null, c] }), merged, merged).courses).toEqual([
      null,
      null,
      c,
    ]);
  });
});
it('switches only a struggling manual flight and holds that renderer through a gesture', () => {
  const pace = new FlightPace(true);
  const v = new WorldSurface(
    {} as HTMLCanvasElement,
    true,
    () => {},
    () => {},
  );
  expect(v.freeFlight(true, pace.slowGraphics)).toBe(false);
  for (let i = 0; i < 5; i++) pace.sample(38, true, 33);
  expect(v.freeFlight(true, pace.slowGraphics)).toBe(true);
  expect(v.freeFlight(true, false)).toBe(true);
  expect(v.freeFlight(false, true)).toBe(false);
});
