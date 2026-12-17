import { describe, it, expect } from 'vitest';
import { accountAccess, courseAccess, sequentialFrom } from './access';
import { days, readLog, chapters } from './expedition';

describe('픽북 계정과 말빛 탐험 권한', () => {
  it('가입 기준 시각부터 순서대로 열고 픽북 관리자는 가입 시점과 관계없이 전체를 본다', () => {
    const before = new Date(sequentialFrom - 1000).toUTCString();
    const boundary = new Date(sequentialFrom).toUTCString();
    const after = new Date(sequentialFrom + 1000).toUTCString();
    expect(accountAccess(false, before)).toBe('existing');
    for (const joined of [boundary, after, '', undefined, 'invalid']) {
      expect(accountAccess(false, joined)).toBe('sequential');
      expect(accountAccess(true, joined)).toBe('master');
    }
  });
  it('마스터와 기존 계정은 진도 없이도 열두 장과 마지막 편지를 모두 열 수 있다', () => {
    const log = readLog(null);
    log.last = 320;
    for (const access of ['master', 'existing'] as const) {
      const gate = courseAccess(access, log);
      expect(gate.next).toBe(320);
      expect(gate.canEnd).toBe(true);
      expect(gate.completed).toBe(0);
      expect(days.every((_, i) => gate.canOpen(i))).toBe(true);
      expect([-1, 0.5, days.length].some(gate.canOpen)).toBe(false);
    }
  });
  it('비회원과 무료 회원은 99일 차까지 순서대로 열고, 100일 차에서 멈춘다', () => {
    const log = readLog(JSON.stringify({ steps: Array(99).fill(6) }));
    const free = courseAccess('free', log);
    expect(free.canOpen(98)).toBe(true);
    expect(free.canOpen(99)).toBe(false);
    expect(free.boundary).toBe(true);
    expect(free.next).toBe(99);
    expect(courseAccess('sequential', log).canOpen(99)).toBe(true);
    expect(courseAccess('sequential', log).canOpen(100)).toBe(false);
    log.steps[3] = 5;
    expect(courseAccess('free', log).boundary).toBe(false);
    expect(courseAccess('free', log).next).toBe(3);
    expect(courseAccess('free', log).canOpen(98)).toBe(false);
    expect(courseAccess('master', log).canOpen(364)).toBe(true);
  });
  it('365일 내내 여섯 번째 별에서 다음 수업이 열리고 완주해야 맺음말이 보인다', () => {
    const log = readLog(null);
    for (const [i, day] of days.entries()) {
      log.steps[i] = day.count - 1;
      const gate = courseAccess('sequential', log);
      expect(gate.next).toBe(i);
      expect(gate.completed).toBe(i);
      expect(gate.canOpen(i)).toBe(true);
      expect(gate.canOpen(i + 1)).toBe(false);
      expect(gate.canEnd).toBe(false);
      expect(chapters.filter((c) => gate.canOpen(c.start))).toEqual(
        chapters.filter((c) => c.start <= i),
      );
      log.steps[i] = day.count;
    }
    const end = courseAccess('sequential', log);
    expect(end.next).toBeUndefined();
    expect(end.canEnd).toBe(true);
    expect(end.completed).toBe(days.length);
    expect(days.every((_, i) => end.canOpen(i))).toBe(true);
    expect(end.full).toBe(false);
  });
  it('아이마다 첫 미완료 수업을 찾고, 복습과 건너뛴 기록이 다음 수업을 바꾸지 않는다', () => {
    const a = readLog(JSON.stringify({ steps: [6, 6, 3, 0, 6], last: 4 }));
    const b = readLog(null);
    for (const last of [4, 0]) {
      a.last = last;
      const gate = courseAccess('sequential', a);
      expect(gate.completed).toBe(2);
      expect(gate.next).toBe(2);
      expect([0, 1, 2].every(gate.canOpen)).toBe(true);
      expect([3, 4, 5, 364].some(gate.canOpen)).toBe(false);
    }
    expect(courseAccess('sequential', b).next).toBe(0);
    expect(courseAccess('sequential', b).canOpen(1)).toBe(false);
  });
});
