import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Clip } from './ambience';
import { days, loadDay } from './expedition';
import { audioFor, readingTimer } from './answerReading';
import { audioFile, readingScript, readingsFor } from './readings';
import { lessonText, readAloud, readingLinks, wordLinks } from './lesson';

const cards = (await Promise.all(days.map((_, i) => loadDay(i)))).flatMap((d) => d.missions);

describe('정답을 읽는 시간', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });
  it('음소거해도 훈음 둘과 낱말을 짚고 3초 전에는 넘어갈 수 없다', () => {
    vi.useFakeTimers();
    vi.stubGlobal('window', globalThis);
    const cue = vi.fn(),
      ready = vi.fn();
    const stop = readingTimer(3, cue, ready);
    vi.advanceTimersByTime(999);
    expect(cue.mock.calls).toEqual([[0]]);
    vi.advanceTimersByTime(1000);
    expect(cue.mock.calls).toEqual([[0], [1]]);
    vi.advanceTimersByTime(1000);
    expect(cue.mock.calls).toEqual([[0], [1], [2]]);
    expect(ready).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(ready).toHaveBeenCalledOnce();
    stop();
  });
  it('훈음이 길면 다음 소리가 기다리고 낱말까지 다 읽은 뒤에만 넘긴다', async () => {
    vi.useFakeTimers();
    vi.stubGlobal('window', globalThis);
    const clips: Clip[] = Array.from({ length: 3 }, () => ({ onended: null, stop: vi.fn() }));
    const ready = vi.fn();
    const cue = vi.fn(async (i: number) => clips[i]);
    const stop = readingTimer(3, cue, ready);
    await vi.advanceTimersByTimeAsync(1300);
    expect(cue.mock.calls).toEqual([[0]]);
    clips[0].onended!();
    await vi.advanceTimersByTimeAsync(1200);
    expect(cue.mock.calls).toEqual([[0], [1]]);
    clips[1].onended!();
    await vi.advanceTimersByTimeAsync(1300);
    expect(cue.mock.calls).toEqual([[0], [1], [2]]);
    expect(ready).not.toHaveBeenCalled();
    clips[2].onended!();
    await vi.advanceTimersByTimeAsync(200);
    expect(ready).toHaveBeenCalledOnce();
    stop();
  });

  it('음성 요청이 실패하거나 멈춰도 다음 문제로 이동할 수 있다', async () => {
    vi.useFakeTimers();
    vi.stubGlobal('window', globalThis);
    const ready = vi.fn();
    const cue = vi.fn((i: number) =>
      i === 0 ? Promise.reject(new Error('offline')) : new Promise<Clip>(() => {}),
    );
    readingTimer(3, cue, ready);
    await vi.advanceTimersByTimeAsync(10000);
    expect(cue.mock.calls).toEqual([[0], [1], [2]]);
    expect(ready).toHaveBeenCalledOnce();
  });

  it('퀴즈를 떠나면 이전 문제의 두 번째 음과 버튼이 남지 않는다', () => {
    vi.useFakeTimers();
    vi.stubGlobal('window', globalThis);
    const cue = vi.fn(),
      ready = vi.fn();
    const stop = readingTimer(3, cue, ready);
    vi.advanceTimersByTime(340);
    stop();
    vi.advanceTimersByTime(4000);
    expect(cue.mock.calls).toEqual([[0]]);
    expect(ready).not.toHaveBeenCalled();
  });
  it('수중의 두 훈음과 상록수의 학습 글자를 낱말 순서대로 읽는다', () => {
    expect(readingScript(cards.find((c) => c.target === '수중/물')!)).toEqual([
      '물 수',
      '속 중',
      '수중',
    ]);
    expect(readingScript(cards.find((c) => c.word === '가로수')!)).toEqual(['나무 수', '가로수']);
    expect(readingsFor(cards.find((c) => c.target === '상록수')!).map((p) => p.index)).toEqual([
      0, 2,
    ]);
    const twin = cards.filter((c) => c.word === '수상');
    expect(new Set(twin.map((c) => readingsFor(c)[0].text)).size).toBe(2);
  });
  it('365일 수업의 모든 훈음과 낱말에 해당하는 음성 파일을 서로 구별해 불러온다', () => {
    const texts = new Set(cards.flatMap(readingScript));
    const urls = new Set<string>();
    for (const text of texts) {
      const url = audioFor(text);
      expect(url, text).toMatch(/\.mp3(?:\?|$)/);
      if (url) urls.add(url);
    }
    expect(urls.size).toBe(texts.size);
    expect(audioFor('없는 훈음')).toBeUndefined();
  });

  it('일 년 전체에서 화면의 훈음, 글자 순서와 녹음 대본이 일치한다', () => {
    const names = new Map<string, string>();
    for (const card of cards) {
      const list = readingsFor(card);
      expect(readingScript(card).at(-1)).toBe(card.word);
      expect(wordLinks(lessonText('[' + card.target + ']').hits, card.target)).toEqual(
        [...card.word].map(() => true),
      );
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

describe('같은 소리를 문장 속에서 다시 만날 때', () => {
  it('물 수만 세 번 짚고 모은 별의 수와 할 수는 따라가지 않는다', () => {
    const swimmer = cards[2];
    const { hits } = lessonText(swimmer.discovery + ' 모은 별의 [수/셈]를 셀 수 있어.');
    expect(hits.map((h) => h.word)).toEqual(['수상', '수중', '수영', '수']);
    expect(hits.map((h) => h.tones[0])).toEqual([1, 1, 1, 0]);
    expect(readingLinks(hits, swimmer.stars)).toEqual([0, -1, 0, -1, 0, 1, -1]);
  });

  it('솔방울의 개수와 모은 별의 수를 같은 셈 수로 묶는다', () => {
    const count = cards.find((c) => c.view === 'count')!;
    const { hits } = lessonText(count.discovery);
    expect(hits.map((h) => h.word)).toEqual(['개수', '수']);
    expect(hits[0].tones[1]).toBe(0);
    expect(hits[1].tones[0]).toBe(0);
    expect(readingLinks(hits, count.stars)).toEqual([0, 1, 1]);
  });

  it('같은 수상도, 같은 금빛 수도 각각 뜻에 맞춰 따로 짚는다', () => {
    const prize = cards.find((c) => c.target === '수상/받다')!;
    const { hits } = lessonText('[수상/물] 스키 대회에서 [수상/받다]했어.');
    expect(readingLinks(hits, prize.stars)).toEqual([-1, -1, 0, 1]);
    expect(wordLinks(hits, prize.target)).toEqual([false, false, true, true]);
    const tree = cards.find((c) => c.word === '가로수')!;
    const gold = lessonText('[수면/자다] [가로수]').hits;
    expect(gold[0].tones[0]).toBe(gold[1].tones[2]);
    expect(readingLinks(gold, tree.stars)).toEqual([-1, -1, -1, -1, 0]);
  });
});
