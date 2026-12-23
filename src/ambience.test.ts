import { describe, expect, it } from 'vitest';
import {
  BGM_LEVEL,
  DUCKED_LEVEL,
  bgmUrl,
  createAmbience,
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
    expect(import.meta.env.BASE_URL.endsWith('/')).toBe(true);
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
    ambience.enable();
    expect(ready).toBe(true);
  });

  it('기본은 소리 켜짐, 첫 동작과 무음 해제에는 음악만 재생한다', async () => {
    for (const value of [null, 'on', 'bad']) {
      const player = bed();
      const saved = store(value);
      const ambience = createAmbience(player, saved);
      expect(ambience.sound).toBe(true);
      expect(player.clips).toHaveLength(0);
      ambience.unlock();
      ambience.unlock();
      await flush();
      expect(player.clips.map(c => c.url)).toEqual([bgmUrl()]);
      expect(player.ramps.at(-1)?.gain).toBe(BGM_LEVEL);
      ambience.disable();
      expect(saved.value).toBe('off');
      expect(createAmbience(bed(), saved).sound).toBe(false);
      expect(player.ramps.at(-1)?.gain).toBe(0);
      expect(player.clips[0].stopped).toBe(true);
      expect(player.clips[0].after).toBeGreaterThan(0);
      ambience.enable();
      await flush();
      expect(saved.value).toBe('on');
      expect(player.clips.map(c => c.url)).toEqual([bgmUrl(), bgmUrl()]);
      expect(player.clips.every(c => c.loop)).toBe(true);
    }
  });

  it('꺼 둔 상태의 첫 손길은 음악을 시작하지 않는다', () => {
    const player = bed();
    const ambience = createAmbience(player, store('off'));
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
    await flush();
    expect(player.clips).toHaveLength(1);
    expect(player.clips.every((clip) => clip.stopped)).toBe(true);
  });

  it('별의 대사를 멈추고 훈음과 낱말을 차례로 읽은 뒤 음악이 돌아온다', async () => {
    const player = bed();
    const sound = createAmbience(player, store('off'));
    expect(sound.reading()).toBeUndefined();
    sound.enable();
    await flush();
    const reaction = sound.reading()!;
    await reaction.say('까꿍.mp3');
    const speaker = sound.reading()!;
    expect(player.clips.at(-1)?.stopped).toBe(true);
    reaction.stop();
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
      for (let i = 0; i < 2; i++) player.release();
      await pending;
      await speaker.say('속-중.mp3');
      expect(player.clips.filter((c) => !c.loop).every((c) => c.stopped)).toBe(true);
      expect(player.clips.map((clip) => clip.url)).toEqual([bgmUrl(), '물-수.mp3']);
    }
  });
});
