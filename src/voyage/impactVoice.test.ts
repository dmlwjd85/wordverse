import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { ContactLog, impactFor, planetLines, type Face } from './impact';
import { themeFor } from './theme';
import dictionary from '../malbitInitial.json';
import { ImpactVoices, voiceKey } from './impactVoice';

const states = vi.hoisted(() => ({ muted: false, context: {} as AudioContext, stop: vi.fn(), started: vi.fn() }));
vi.mock('../ambience', () => ({
  soundOn: () => !states.muted,
  readingContext: () => states.context,
  beginReading: () => ({
    stop: states.stop,
    immediate: (start: () => unknown) => start(),
  }),
}));
const water: Face = { root: '水', gloss: '물', color: '#FFA452', theme: 'water' };
const planet = { char: '수', far: 23, face: 0, meanings: [water, { ...water, root: '數' }] };
const resolved = () => new Promise<void>((ok) => setTimeout(ok, 0));
describe('행성의 목소리', () => {
  beforeEach(() => {
    states.muted = false;
    states.context = {
      decodeAudioData: async () => ({ duration: 1 }),
      createBufferSource: () => ({
        playbackRate: { value: 1 },
        connect: () => ({ connect: vi.fn() }),
        start: states.started,
      }),
      createGain: () => ({ gain: { value: 0 } }),
    } as unknown as AudioContext;
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({ ok: true, arrayBuffer: async () => new ArrayBuffer(1) })),
    );
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.clearAllMocks();
  });

  it('primes the upcoming face and starts synchronously with no network on contact', async () => {
    const sounds = new ImpactVoices(),
      log = new ContactLog();
    sounds.warm(0, [planet], planet, log);
    await resolved();
    expect(fetch).toHaveBeenCalledTimes(3);
    const hit = log.enter('수', water, 0)!;
    sounds.say(hit);
    expect(states.started).toHaveBeenCalledTimes(1);
    expect(fetch).toHaveBeenCalledTimes(3);
    expect(log.nextLine('수', water)).toBe(impactFor('수', water, 1).text);
    sounds.say(impactFor('수', planet.meanings[1], 0));
    expect(states.stop).toHaveBeenCalledTimes(1);
    expect(states.started).toHaveBeenCalledTimes(2);
    sounds.reset();
    expect(states.stop).toHaveBeenCalledTimes(2);
  });
  it('stays silent when muted and does not play late downloads after leaving the sky', async () => {
    const sounds = new ImpactVoices(),
      hit = impactFor('수', water, 0);
    states.muted = true;
    sounds.warm(1, [], planet, new ContactLog());
    sounds.say(hit);
    expect(fetch).not.toHaveBeenCalled();
    states.muted = false;
    sounds.say(hit);
    sounds.reset();
    await resolved();
    expect(states.started).not.toHaveBeenCalled();
  });
  it('uses the prepared exclamation once on a slow miss and drops stale audio', async () => {
    const sounds = new ImpactVoices();
    sounds.warm(0, [], planet, new ContactLog());
    await resolved();
    vi.useFakeTimers();
    let release!: () => void;
    const waiting = new Promise<void>((ok) => {
      release = ok;
    });
    vi.stubGlobal('fetch', async () => {
      await waiting;
      return { ok: true, arrayBuffer: async () => new ArrayBuffer(1) };
    });
    sounds.say(impactFor('화', { ...water, root: '火' }, 0));
    await vi.advanceTimersByTimeAsync(70);
    expect(states.started).toHaveBeenCalledTimes(1);
    release();
    await vi.advanceTimersByTimeAsync(500);
    expect(states.started).toHaveBeenCalledTimes(1);
  });
  it('has a unique local recording for every dictionary, repeat and sleeping response', () => {
    const wanted = new Set([...Object.values(planetLines), '앗! 깜짝이야!']);
    for (const [key, entry] of Object.entries(dictionary.entries)) {
      const face = { ...water, root: key.slice(1), gloss: String(entry[0]), theme: themeFor(String(entry[0])) };
      for (let i = 0; i < 4; i++) wanted.add(impactFor(key[0], face, i).text);
    }
    for (let i = 0; i < 6; i++) wanted.add(impactFor('수', undefined, i).text);
    const files = import.meta.glob('../../public/voyage/ouch1/*.mp3');
    const keys = new Set(Array.from(wanted, voiceKey));
    expect(keys.size).toBe(wanted.size);
    const missing = [...keys].filter((key) => !(`../../public/voyage/ouch1/${key}.mp3` in files));
    expect(missing).toEqual([]);
  });
});
