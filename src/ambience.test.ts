import { describe, expect, it } from 'vitest';
import {
  BGM_LEVEL,
  DUCKED_LEVEL,
  bgmUrl,
  createAmbience,
  greetingUrl,
  savedChoice,
  type Bed,
  type Clip,
  type SoundStore,
} from './ambience';

function store(initial: string | null = null): SoundStore & { value: string | null } {
  const box = { value: initial };
  return {
    get value() {
      return box.value;
    },
    set value(next: string | null) {
      box.value = next;
    },
    get: () => box.value,
    set: (next) => {
      box.value = next;
    },
  };
}

type Played = Clip & {
  loop: boolean;
  url: string;
  stopped: boolean;
  after?: number;
  finish: () => void;
};

function bed(hold = false) {
  const clips: Played[] = [];
  const ramps: { gain: number; seconds: number }[] = [];
  const pending: (() => void)[] = [];
  let resumes = 0;
  const api: Bed & {
    clips: typeof clips;
    ramps: typeof ramps;
    resumes: () => number;
    release: () => void;
  } = {
    clips,
    ramps,
    resumes: () => resumes,
    release() {
      pending.shift()?.();
    },
    resume() {
      resumes += 1;
    },
    ramp(gain, seconds) {
      ramps.push({ gain, seconds });
    },
    play(url, loop) {
      let onended: (() => void) | null = null;
      const clip = {
        loop,
        url,
        stopped: false,
        after: undefined as number | undefined,
        stop(after?: number) {
          clip.stopped = true;
          clip.after = after;
        },
        get onended() {
          return onended;
        },
        set onended(fn: (() => void) | null) {
          onended = fn;
        },
        finish() {
          onended?.();
        },
      };
      const ready = () => {
        clips.push(clip);
        return clip;
      };
      if (!hold) return Promise.resolve(ready());
      return new Promise<Clip>((resolve) => pending.push(() => resolve(ready())));
    },
  };
  return api;
}

async function flush() {
  for (let i = 0; i < 6; i++) await Promise.resolve();
}

describe('비춤 소리', () => {
  it('오디오 주소를 사이트 경로 아래에 둔다', () => {
    expect(bgmUrl()).toBe(import.meta.env.BASE_URL + 'audio/wordverse-bgm.mp3');
    expect(greetingUrl()).toBe(import.meta.env.BASE_URL + 'audio/bichum-vocabulary-greeting.mp3');
    expect(import.meta.env.BASE_URL.endsWith('/')).toBe(true);
    expect(bgmUrl()).not.toBe(greetingUrl());
  });

  it('켜기 끄기와 빈 값만 설정으로 인정한다', () => {
    expect(savedChoice(null)).toBeNull();
    expect(savedChoice('on')).toBe('on');
    expect(savedChoice('off')).toBe('off');
    expect(savedChoice('yes')).toBeNull();
  });

  it('만들기만으로는 재생하지 않고 손을 대기 전에는 소리를 열지 않는다', () => {
    const player = bed();
    const saved = store('on');
    const ambience = createAmbience(player, saved);
    expect(ambience.sound).toBe(true);
    expect(ambience.chosen).toBe(true);
    expect(player.resumes()).toBe(0);
    expect(player.clips).toHaveLength(0);
    ambience.unlock();
    expect(player.resumes()).toBe(1);
  });

  it('소리를 켜는 손길 안에서 바로 재생을 준비한다', () => {
    let open = false;
    let ready = false;
    const ambience = createAmbience(
      {
        resume() {
          open = true;
        },
        ramp() {},
        play() {
          ready = open;
          return new Promise<Clip>(() => {});
        },
      },
      store(),
    );
    expect(ambience.chosen).toBe(false);
    ambience.enable();
    expect(ready).toBe(true);
  });

  it('소리를 켜면 배경음을 낮추고 인사를 한 번만 시작한다', async () => {
    const player = bed();
    const saved = store();
    const ambience = createAmbience(player, saved);
    expect(ambience.sound).toBe(false);
    ambience.enable();
    expect(saved.value).toBe('on');
    await flush();
    expect(player.ramps[0]?.gain).toBe(DUCKED_LEVEL);
    expect(player.ramps[0]?.seconds).toBeGreaterThan(0);
    expect(DUCKED_LEVEL).toBeLessThan(BGM_LEVEL);
    const voice = player.clips.find((clip) => !clip.loop);
    const music = player.clips.find((clip) => clip.loop);
    expect(voice?.url).toBe(greetingUrl());
    expect(music?.url).toBe(bgmUrl());
    expect(music?.loop).toBe(true);
    voice?.finish();
    expect(player.ramps.at(-1)?.gain).toBe(BGM_LEVEL);
    expect(music?.stopped).toBe(false);
    ambience.disable();
    expect(saved.value).toBe('off');
    expect(ambience.chosen).toBe(true);
    expect(player.ramps.at(-1)?.gain).toBe(0);
    expect(music?.stopped).toBe(true);
    expect(music?.after).toBeGreaterThan(0);
    ambience.enable();
    await flush();
    expect(player.clips.filter((clip) => !clip.loop)).toHaveLength(1);
    expect(player.ramps.at(-1)?.gain).toBe(BGM_LEVEL);
  });

  it('꺼 둔 상태의 첫 손길은 음악을 시작하지 않는다', () => {
    const player = bed();
    const ambience = createAmbience(player, store());
    ambience.unlock();
    expect(player.resumes()).toBe(0);
    expect(player.clips).toHaveLength(0);
  });

  it('불러오던 중 끄면 도착한 소리를 바로 멈춘다', async () => {
    const player = bed(true);
    const ambience = createAmbience(player, store());
    ambience.enable();
    ambience.disable();
    player.release();
    player.release();
    await flush();
    expect(ambience.greeted).toBe(false);
    expect(player.clips).toHaveLength(2);
    expect(player.clips.every((clip) => clip.stopped)).toBe(true);
  });

  it('인사와 겹치지 않게 한 번씩 읽고, 끝나면 배경음이 돌아온다', async () => {
    const player = bed();
    const sound = createAmbience(player, store());
    expect(sound.reading()).toBeUndefined();
    sound.enable();
    await flush();
    const greeting = player.clips.find((c) => !c.loop)!;
    const speaker = sound.reading()!;
    expect(greeting.stopped).toBe(true);
    greeting.finish();
    expect(player.ramps.at(-1)?.gain).toBe(DUCKED_LEVEL);
    await speaker.say('물-수.mp3');
    await speaker.say('속-중.mp3');
    const word = await speaker.say('수중.mp3');
    expect(word).toBe(player.clips.at(-1));
    expect(player.clips.slice(-3).map((c) => [c.url, c.stopped])).toEqual([
      ['물-수.mp3', true],
      ['속-중.mp3', true],
      ['수중.mp3', false],
    ]);
    speaker.stop();
    expect(player.clips.at(-1)?.stopped).toBe(true);
    expect(player.ramps.at(-1)?.gain).toBe(BGM_LEVEL);
    expect(player.clips.find((c) => c.loop)?.stopped).toBe(false);
  });

  it('문제를 떠나거나 음소거하면 뒤늦게 도착한 소리와 남은 음을 재생하지 않는다', async () => {
    for (const mute of [false, true]) {
      const player = bed(true);
      const sound = createAmbience(player, store());
      sound.enable();
      const speaker = sound.reading()!;
      const pending = speaker.say('물-수.mp3');
      if (mute) sound.disable();
      else speaker.stop();
      for (let i = 0; i < 3; i++) player.release();
      await pending;
      await speaker.say('속-중.mp3');
      expect(player.clips.filter((c) => !c.loop).every((c) => c.stopped)).toBe(true);
      expect(player.clips.map((clip) => clip.url)).toEqual([greetingUrl(), bgmUrl(), '물-수.mp3']);
    }
  });
});
