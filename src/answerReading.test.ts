import { afterEach, describe, expect, it, vi } from 'vitest';
import { days, loadDay } from './expedition';
import { readingTimer } from './answerReading';
import { audioFile, readingsFor } from './readings';
import { lessonText, readAloud } from './lesson';

const cards = (await Promise.all(days.map((_, i) => loadDay(i)))).flatMap((d) => d.missions);

describe('정답을 읽는 시간', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });
  it('한 번씩 두 음을 짚고, 3초 전에는 넘어갈 수 없다', () => {
    vi.useFakeTimers();
    vi.stubGlobal('window', globalThis);
    const cue = vi.fn(),
      ready = vi.fn();
    const stop = readingTimer(2, cue, ready);
    vi.advanceTimersByTime(1499);
    expect(cue.mock.calls).toEqual([[0]]);
    vi.advanceTimersByTime(1500);
    expect(cue.mock.calls).toEqual([[0], [1]]);
    expect(ready).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(ready).toHaveBeenCalledOnce();
    stop();
  });
  it('퀴즈를 떠나면 이전 문제의 두 번째 음과 버튼이 남지 않는다', () => {
    vi.useFakeTimers();
    vi.stubGlobal('window', globalThis);
    const cue = vi.fn(),
      ready = vi.fn();
    const stop = readingTimer(2, cue, ready);
    vi.advanceTimersByTime(340);
    stop();
    vi.advanceTimersByTime(4000);
    expect(cue.mock.calls).toEqual([[0]]);
    expect(ready).not.toHaveBeenCalled();
  });
  it('수중의 두 훈음과 상록수의 학습 글자를 낱말 순서대로 읽는다', () => {
    expect(readingsFor(cards.find((c) => c.target === '수중/물')!).map((p) => p.text)).toEqual([
      '물 수',
      '속 중',
    ]);
    expect(readingsFor(cards.find((c) => c.target === '상록수')!).map((p) => p.index)).toEqual([
      0, 2,
    ]);
    const twin = cards.filter((c) => c.word === '수상');
    expect(new Set(twin.map((c) => readingsFor(c)[0].text)).size).toBe(2);
  });
  it('일 년 전체에서 화면의 훈음, 글자 순서와 녹음 대본이 일치한다', () => {
    const names = new Map<string, string>();
    for (const card of cards) {
      const list = readingsFor(card);
      expect(list.length).toBeGreaterThan(0);
      expect(list.length).toBeLessThanOrEqual(2);
      for (const { text, index, sense } of list) {
        expect(card.word[index]).toBe(sense.char);
        expect(text).toBe(lessonText(readAloud(sense)).text);
        const file = audioFile(text);
        expect(file).toMatch(/^[가-힣-]+\.mp3$/);
        expect(names.get(file) ?? text).toBe(text);
        names.set(file, text);
      }
    }
    expect(names.size).toBeGreaterThan(300);
  });
});
