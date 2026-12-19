import { activityNow, cancelStudy, isInactive, setupActivity, studyDelay } from './activity';
import { refresh } from './icons';
import { icon, make } from './ui';

const storageKey = 'malbit:sound';
const VOICE = 1;
const FADE_IN = 1.15;
const FADE_OUT = 0.65;
const DUCK_IN = 0.4;
const DUCK_OUT = 0.85;

/** Gentle lullaby under the UI chimes. */
export const BGM_LEVEL = 0.14;
/** Background level while the greeting is speaking. */
export const DUCKED_LEVEL = 0.035;

export type Clip = {
  stop: (afterSeconds?: number) => void;
  onended: (() => void) | null;
};

export type Bed = {
  resume: () => void;
  ramp: (gain: number, seconds: number) => void;
  play: (url: string, loop: boolean, current?: () => boolean) => Promise<Clip | undefined>;
};

export type SoundStore = {
  get: () => string | null;
  set: (value: string) => void;
};

export function savedChoice(raw: string | null): 'on' | 'off' | null {
  return raw === 'on' || raw === 'off' ? raw : null;
}

export function bgmUrl() {
  return import.meta.env.BASE_URL + 'audio/wordverse-bgm.mp3';
}

export function greetingUrl() {
  return import.meta.env.BASE_URL + 'audio/bichum-vocabulary-greeting.mp3';
}

export function createAmbience(bed: Bed, store: SoundStore) {
  let sound = savedChoice(store.get()) === 'on';
  let greeted = false;
  let greetingPending = false;
  let active = false;
  let generation = 0;
  let music: Clip | undefined;
  let voice: Clip | undefined;
  let speech = 0;

  function halt() {
    generation += 1;
    speech += 1;
    active = false;
    greetingPending = false;
    const fading = music;
    const speaking = voice;
    music = undefined;
    voice = undefined;
    try {
      bed.ramp(0, FADE_OUT);
      fading?.stop(FADE_OUT);
      speaking?.stop(0.08);
    } catch {
      /* The toggle should still land on silence. */
    }
  }

  async function speak(ticket: number) {
    const id = ++speech;
    greetingPending = true;
    let clip: Clip | undefined;
    try {
      clip = await bed.play(greetingUrl(), false, () => id === speech);
    } catch {
      clip = undefined;
    }
    if (id !== speech || ticket !== generation || !sound) {
      clip?.stop();
      return;
    }
    if (!clip) {
      greetingPending = false;
      bed.ramp(BGM_LEVEL, DUCK_OUT);
      return;
    }
    greeted = true;
    greetingPending = false;
    voice = clip;
    clip.onended = () => {
      if (voice === clip) voice = undefined;
      if (sound && id === speech) bed.ramp(BGM_LEVEL, DUCK_OUT);
    };
  }

  async function start() {
    if (active) return;
    active = true;
    const ticket = generation;
    const greet = !greeted && !greetingPending;
    bed.ramp(greet ? DUCKED_LEVEL : BGM_LEVEL, greet ? DUCK_IN : FADE_IN);
    if (greet) void speak(ticket);
    let clip: Clip | undefined;
    try {
      clip = await bed.play(bgmUrl(), true);
    } catch {
      clip = undefined;
    }
    if (ticket !== generation || !sound) {
      clip?.stop();
      if (ticket === generation) active = false;
      return;
    }
    if (!clip) {
      active = false;
      return;
    }
    music = clip;
  }

  return {
    // A single review owns the voice channel through the final word. A late
    // greeting or a slow download must not interrupt a newer reading.
    reading() {
      if (!sound) return;
      const id = ++speech;
      let part = 0;
      greeted = true;
      greetingPending = false;
      voice?.stop();
      voice = undefined;
      bed.resume();
      bed.ramp(DUCKED_LEVEL, 0.1);
      return {
        async say(url: string) {
          if (speech !== id) return;
          const index = ++part;
          const current = () => speech === id && part === index;
          voice?.stop();
          voice = undefined;
          try {
            const clip = await bed.play(url, false, current);
            if (current()) {
              voice = clip;
              return clip;
            }
            clip?.stop();
          } catch {
            // The visual cue and the next button work even without audio.
          }
        },
        stop() {
          if (speech !== id) return;
          speech++;
          voice?.stop();
          voice = undefined;
          bed.ramp(BGM_LEVEL, DUCK_OUT);
        },
      };
    },
    get sound() {
      return sound;
    },
    get greeted() {
      return greeted;
    },
    get chosen() {
      return savedChoice(store.get()) != null;
    },
    enable() {
      sound = true;
      store.set('on');
      bed.resume();
      void start();
    },
    disable() {
      sound = false;
      store.set('off');
      halt();
    },
    unlock() {
      if (!sound) return;
      bed.resume();
      void start();
    },
  };
}

const memory: SoundStore = {
  get() {
    try {
      return localStorage.getItem(storageKey);
    } catch {
      return null;
    }
  },
  set(value) {
    try {
      localStorage.setItem(storageKey, value);
    } catch {
      /* Keep the choice for this session only. */
    }
  },
};

function createBed() {
  let mode: 'web' | 'html' = 'web';
  let ctx: AudioContext | undefined;
  let bgmGain: GainNode | undefined;
  let voiceGain: GainNode | undefined;
  let unlocked = false;
  let loopNode: AudioBufferSourceNode | undefined;
  let voiceNode: AudioBufferSourceNode | undefined;
  let htmlBgm: HTMLAudioElement | undefined;
  let htmlVoice: HTMLAudioElement | undefined;
  let level = 0;
  const htmlTimers = new Map<HTMLAudioElement, number>();
  const decoded = new Map<string, Promise<AudioBuffer>>();

  function ensureContext() {
    if (mode === 'html' || ctx) return ctx;
    const AC = window.AudioContext;
    if (!AC) {
      mode = 'html';
      return;
    }
    try {
      ctx = new AC();
    } catch {
      mode = 'html';
      return;
    }
    bgmGain = ctx.createGain();
    bgmGain.gain.value = 0;
    bgmGain.connect(ctx.destination);
    voiceGain = ctx.createGain();
    voiceGain.gain.value = VOICE;
    voiceGain.connect(ctx.destination);
    return ctx;
  }

  function decode(context: AudioContext, url: string) {
    let pending = decoded.get(url);
    if (!pending) {
      // Only request audio after sound is enabled. Cache the decoded clip once.
      pending = fetch(url)
        .then((response) => {
          if (!response.ok) throw new Error(String(response.status));
          return response.arrayBuffer();
        })
        .then((bytes) => context.decodeAudioData(bytes));
      pending.catch(() => decoded.delete(url));
      // Keep only the recent questions, the greeting and the music decoded.
      if (decoded.size >= 16) {
        const oldest = [...decoded.keys()].find((key) => key !== bgmUrl() && key !== greetingUrl());
        if (oldest) decoded.delete(oldest);
      }
      decoded.set(url, pending);
    }
    return pending;
  }

  function stopNode(node: AudioBufferSourceNode | undefined, after: number) {
    if (!node || !ctx) return;
    try {
      node.stop(after > 0 ? ctx.currentTime + after : undefined);
    } catch {
      /* Already stopped. */
    }
  }

  function animateHtml(el: HTMLAudioElement, to: number, seconds: number) {
    const previous = htmlTimers.get(el);
    if (previous) cancelStudy(previous);
    const from = el.volume;
    const t0 = activityNow();
    const step = () => {
      const p = seconds <= 0 ? 1 : Math.min(1, (activityNow() - t0) / (seconds * 1000));
      el.volume = from + (to - from) * p;
      if (p >= 1) htmlTimers.delete(el);
      else htmlTimers.set(el, studyDelay(step, 40));
    };
    step();
  }

  function htmlPlay(url: string, loop: boolean): Clip {
    const el = new Audio(url);
    el.loop = loop;
    el.preload = 'auto';
    el.volume = loop ? level : VOICE;
    if (loop) {
      htmlBgm?.pause();
      htmlBgm = el;
    } else {
      htmlVoice?.pause();
      htmlVoice = el;
    }
    if (!isInactive()) void el.play().catch(() => {});
    const clip: Clip = {
      onended: null,
      stop(after = 0) {
        const wait = Math.max(after, 0.08);
        if (!loop) animateHtml(el, 0, wait);
        window.setTimeout(() => {
          el.pause();
          if (htmlBgm === el) htmlBgm = undefined;
          if (htmlVoice === el) htmlVoice = undefined;
        }, wait * 1000);
      },
    };
    el.onended = () => clip.onended?.();
    return clip;
  }

  async function webPlay(
    url: string,
    loop: boolean,
    current?: () => boolean,
  ): Promise<Clip | undefined> {
    const context = ensureContext();
    if (!context || !bgmGain || !voiceGain) return htmlPlay(url, loop);
    try {
      const buffer = await decode(context, url);
      if (current && !current()) return;
      if (mode === 'html' || !bgmGain || !voiceGain) return htmlPlay(url, loop);
      const src = context.createBufferSource();
      src.buffer = buffer;
      // Sample-accurate loop, so the crossfaded file does not leave an mp3 gap.
      src.loop = loop;
      if (!loop) {
        const now = context.currentTime;
        voiceGain.gain.cancelScheduledValues(now);
        voiceGain.gain.setValueAtTime(VOICE, now);
      }
      src.connect(loop ? bgmGain : voiceGain);
      if (loop) {
        stopNode(loopNode, 0);
        loopNode = src;
      } else {
        stopNode(voiceNode, 0);
        voiceNode = src;
      }
      src.start();
      const clip: Clip = {
        onended: null,
        stop(after = 0) {
          const release = () => {
            stopNode(src, 0);
            if (loopNode === src) loopNode = undefined;
            if (voiceNode === src) voiceNode = undefined;
          };
          if (after <= 0) {
            release();
            return;
          }
          if (!loop && voiceGain) {
            const now = context.currentTime;
            voiceGain.gain.cancelScheduledValues(now);
            voiceGain.gain.setValueAtTime(Math.max(voiceGain.gain.value, 0.0001), now);
            voiceGain.gain.linearRampToValueAtTime(0.0001, now + after);
          }
          // Stop later so a fade can finish, unless a new clip replaced this one.
          window.setTimeout(() => {
            if (loop ? loopNode === src : voiceNode === src) release();
          }, after * 1000);
        },
      };
      src.onended = () => clip.onended?.();
      return clip;
    } catch {
      if (current && !current()) return;
      // One missing reading should never switch off Web Audio for the music.
      if (!loop && url !== greetingUrl()) return;
      mode = 'html';
      stopNode(loop ? loopNode : voiceNode, 0);
      if (loop) loopNode = undefined;
      else voiceNode = undefined;
      return htmlPlay(url, loop);
    }
  }

  return {
    context: () => ctx,
    pause() {
      if (ctx && ctx.state !== 'closed') void ctx.suspend().catch(() => {});
      htmlBgm?.pause();
      htmlVoice?.pause();
    },
    restore() {
      if (ctx && ctx.state !== 'closed') void ctx.resume().catch(() => {});
      for (const el of [htmlBgm, htmlVoice]) {
        if (el && el.paused && !el.ended) void el.play().catch(() => {});
      }
    },
    resume() {
      if (isInactive()) return;
      const context = ensureContext();
      if (!context) return this.restore();
      if (context.state !== 'running' || mode === 'html') this.restore();
      if (unlocked) return;
      unlocked = true;
      try {
        const silence = context.createBuffer(1, 1, context.sampleRate);
        const src = context.createBufferSource();
        src.buffer = silence;
        src.connect(context.destination);
        src.start();
      } catch {
        /* A later buffer can still start once the context is running. */
      }
    },
    ramp(to: number, seconds: number) {
      level = Math.max(0, to);
      if (ctx && bgmGain) {
        const now = ctx.currentTime;
        const gain = bgmGain.gain;
        gain.cancelScheduledValues(now);
        gain.setValueAtTime(gain.value, now);
        gain.linearRampToValueAtTime(level, now + seconds);
      }
      if (htmlBgm) animateHtml(htmlBgm, level, seconds);
    },
    prepare(url: string) {
      const context = ensureContext();
      if (context && mode === 'web') void decode(context, url).catch(() => {});
    },
    play(url: string, loop: boolean, current?: () => boolean) {
      if (mode === 'html') return Promise.resolve(htmlPlay(url, loop));
      return webPlay(url, loop, current);
    },
  };
}

const bed = createBed();
const ambience = createAmbience(bed, memory);

export function prepareReadings(urls: string[]) {
  if (ambience.sound) for (const url of urls) bed.prepare(url);
}

export const beginReading = () => ambience.reading();

export function tone(rank = 0, win = false) {
  if (isInactive() || !ambience.sound || typeof window === 'undefined' || !window.AudioContext)
    return;
  try {
    bed.resume();
    const context = bed.context();
    if (!context || context.state === 'suspended') return;
    const notes = win
      ? [523, 659, 784, 1046]
      : [330, 392, 440, 523, 587, 660, 784, 880, 988, 1046].slice(rank, rank + 1);
    notes.forEach((n, i) => {
      const osc = context.createOscillator(),
        gain = context.createGain(),
        t = context.currentTime + i * 0.1;
      osc.frequency.value = n;
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.exponentialRampToValueAtTime(0.085, t + 0.018);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.82);
      osc.connect(gain).connect(context.destination);
      osc.start(t);
      osc.stop(t + 0.86);
    });
  } catch {
    /* A missed chime should not turn the lullaby off. */
  }
}

export function setupSound(root: HTMLElement) {
  setupActivity(root, (paused) => {
    if (paused) bed.pause();
    else if (ambience.sound) bed.restore();
  });
  const toggle = root.querySelector<HTMLButtonElement>('.audio')!;
  function apply() {
    const on = ambience.sound;
    const hint = !on && !ambience.chosen;
    toggle.replaceChildren();
    icon(toggle, on ? 'volume-2' : 'volume-x');
    if (hint) make(toggle, 'span', '', '소리 켜기');
    toggle.classList.toggle('listen', hint);
    toggle.setAttribute('aria-label', on ? '소리 끄기' : '소리 켜기');
    toggle.title = hint ? '소리를 켤 수 있어' : on ? '소리 끄기' : '소리 켜기';
    toggle.setAttribute('aria-pressed', String(on));
    refresh();
  }
  toggle.onclick = () => {
    if (ambience.sound) ambience.disable();
    else {
      const welcome = !ambience.greeted;
      ambience.enable();
      if (!welcome) tone(2);
    }
    apply();
  };
  root.addEventListener(
    'pointerdown',
    (e) => {
      if ((e.target as Element | null)?.closest?.('.audio')) return;
      if (!isInactive()) ambience.unlock();
    },
    true,
  );
  root.addEventListener(
    'keydown',
    (e) => {
      if (e.repeat) return;
      if ((e.target as Element | null)?.closest?.('.audio')) return;
      if (!isInactive()) ambience.unlock();
    },
    true,
  );
  apply();
}
