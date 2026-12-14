import { expect, it, vi } from 'vitest';
import { refreshFeed, feedVersion, subscribeFeed, palette } from './malbitFeed';
import { analyze, first, parts, wordRanks } from './lexicon';
import { lessonText, readAloud, reading, senseRef } from './lesson';
import { words } from './words';

it('resolves a confirmed reading by root, keeps journal keys and handles revocation', async () => {
  const changed = vi.fn();
  const stop = subscribeFeed(changed);
  const request = vi.fn();
  vi.stubGlobal('fetch', request);
  const publish = async (version: number, entries: object) => {
    request.mockResolvedValueOnce(Response.json({ schema: 1, version, entries }));
    await refreshFeed();
  };
  try {
    const entry = { grade: 10, color: palette[9], hun: '물빛' };
    await publish(1, { 수水: entry, 공共: { ...entry, hun: '함께할' } });
    expect(lessonText('물 [수/물]에 위 [상/위]').text).toBe('물빛 수에 위 상');
    expect(first.id).toBe('수물');
    expect(first.displayGloss).toBe('물빛');
    expect(readAloud(first)).toBe('물빛 [수/물]');
    expect(analyze('수상 스키 대회에서 수상했어요.').map(h => h.tones)).toEqual([[9, 0], [6, 1]]);
    expect(analyze('할 수 있어요.')).toEqual([]);
    expect(reading('수도관')[0]).toBe(9);
    expect(wordRanks('수 상', '水上', [0, null, 0])).toEqual([9, -1, 0]);
    const get = (word: string) => parts(words.find(row => row[0] === word)!)[0];
    expect(get('공원').displayGloss).toBe('함께');
    expect(get('공동').displayGloss).toBe('함께할');
    expect(reading(senseRef(get('공동')).slice(1, -1))).toEqual([9]);
    await publish(0, {});
    await publish(2, { 수水: { ...entry, color: '#000000' } });
    request.mockRejectedValueOnce(Error('offline'));
    await refreshFeed();
    expect(feedVersion()).toBe(1);
    expect(first.rank).toBe(9);
    await publish(2, {});
    expect(first.rank).toBe(0);
    expect(first.displayGloss).toBe('물');
    expect(changed).toHaveBeenCalledTimes(2);
  } finally {
    stop();
    vi.unstubAllGlobals();
  }
});
