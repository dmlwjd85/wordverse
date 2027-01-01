import { expect, it } from 'vitest';
import { dictionaryEntries } from '../malbitFeed';
import { combineTours, nextPort, readTour, visit } from './tour';
import { readBook, writeBook, mergeBook } from './book';

it('visits every awake planet once even across eight-stop breaks and reloads', () => {
  const chars = [...new Set(dictionaryEntries().map(([key]) => key[0]))];
  const ports = chars.map((char, far) => ({ char, far }));
  let here = chars[0], tour = visit(readTour(null), here);
  const seen = new Set([here]);
  for (let i = 1; i < ports.length; ++i) {
    const next = nextPort(tour, ports, here, [chars[0],chars[1]], .87)!;
    expect(next).toBeTruthy();
    expect(seen.has(next)).toBe(false);
    seen.add(next);
    here = next;
    tour = visit(tour, here);
    if (i % 8 === 0) tour = readBook(JSON.parse(writeBook({ ...readBook(null), tour }, 'break'))).tour;
  }
  expect(nextPort(tour, ports, here, [])).toBeUndefined();
  expect(seen.size).toBe(chars.length);
  expect(nextPort(tour, [...ports,{char:'힣',far:400}], here, [])).toBe('힣');
});

it('combines two devices without reviving a completed lap or counting a cancelled trip', () => {
  const mine = readBook({ tour: { round: 2, seen: '수수' } });
  const theirs = readBook({ tour: { round: 2, seen: '중' } });
  const { tour } = mergeBook(mine, readBook(null), theirs);
  expect(tour).toEqual({ round: 2, seen: '수중' });
  const ports = ['수', '중', '하', '공'].map((char,far) => ({char,far}));
  expect(nextPort(tour, ports, '중', ['수','공'])).toBe('공');
  expect(tour.seen).toBe('수중');
  expect(combineTours(tour, {round: 3, seen:'하'}).seen).toBe('하');
});
