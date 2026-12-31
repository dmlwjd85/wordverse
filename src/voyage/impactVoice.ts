import { beginReading, readingContext, soundOn, type Clip } from '../ambience';
import { isInactive } from '../activity';
import type { ContactLog, Face } from './impact';
import yelp from './ouch.mp3?inline';

// Stable asset IDs for the exact lines shown in the speech balloons. This keeps
// hundreds of recordings out of the JS and out of the first screen's downloads.
export function voiceKey(text: string) {
  let key = 0;
  for (let i = 0; i < text.length; i++) key = (Math.imul(31, key) + text.charCodeAt(i)) >>> 0;
  return key.toString(36);
}
const maxBuffers = 32;
const fallback = '아야!';
const url = (text: string) =>
  text === fallback ? yelp : `${import.meta.env.BASE_URL}voyage/ouch1/${voiceKey(text)}.mp3`;
type Planet = { char: string; face: number; meanings: Face[]; far: number };
type Hit = { text: string; seed: number; style: string };

function play(context: AudioContext, buffer: AudioBuffer, rate: number): Clip {
  const source = context.createBufferSource(),
    volume = context.createGain();
  source.buffer = buffer;
  source.playbackRate.value = rate;
  volume.gain.value = 0.96;
  source.connect(volume).connect(context.destination);
  const clip: Clip = {
    onended: null,
    stop(after = 0) {
      const t = context.currentTime;
      volume.gain.cancelScheduledValues(t);
      volume.gain.setValueAtTime(volume.gain.value, t);
      const fade = Math.min(0.03, after || 0.012);
      volume.gain.linearRampToValueAtTime(0, t + fade);
      source.stop(t + fade);
    },
  };
  source.onended = () => {
    source.disconnect();
    volume.disconnect();
    clip.onended?.();
  };
  source.start();
  return clip;
}

export class ImpactVoices {
  private ready = new Map<string, AudioBuffer>();
  private pending = new Map<string, Promise<AudioBuffer | undefined>>();
  private failed = new Map<string, number>();
  private queue: string[] = [];
  private nextScan = 0;
  private speaker?: ReturnType<typeof beginReading>;
  private ticket = 0;
  private session = 0;

  private touch(text: string, buffer: AudioBuffer) {
    this.ready.delete(text);
    this.ready.set(text, buffer);
    if (this.ready.size > maxBuffers) this.ready.delete(this.ready.keys().next().value!);
  }
  private load(context: AudioContext, text: string) {
    const inflight = this.pending.get(text);
    if (inflight) return inflight;
    const session = this.session;
    const request = fetch(url(text))
      .then((r) => {
        if (!r.ok) throw Error('Recording unavailable');
        return r.arrayBuffer();
      })
      .then((bytes) => context.decodeAudioData(bytes))
      .then((buffer) => {
        if (session !== this.session) return;
        this.touch(text, buffer);
        this.failed.delete(text);
        return buffer;
      })
      .catch(() => {
        if (session === this.session) this.failed.set(text, performance.now() + 30000);
        return undefined;
      })
      .finally(() => {
        if (session !== this.session) return;
        this.pending.delete(text);
        this.pump(context);
      });
    this.pending.set(text, request);
    return request;
  }
  private pump(context: AudioContext) {
    if (!soundOn() || isInactive()) return;
    while (this.pending.size < 3 && this.queue.length) {
      const text = this.queue.shift()!;
      if (!this.ready.has(text) && !this.pending.has(text)) void this.load(context, text);
    }
  }
  // Approach, not collision, pays the network and decode costs. Rebuild the short
  // queue as the pilot changes direction. Never request the whole dictionary.
  warm(now: number, stars: Planet[], target: Planet | undefined, contacts: ContactLog) {
    if (now < this.nextScan || !soundOn() || isInactive()) return;
    this.nextScan = now + 0.18;
    const context = readingContext();
    if (!context) return;
    const near = stars
      .filter((s) => s.far > 0 && s.far < 64 && s !== target)
      .sort((a, b) => a.far - b.far)
      .slice(0, 10);
    if (target) near.unshift(target);
    // The 5 KB exclamation ships inline with the scene, even on a slow connection.
    const wanted = new Set([fallback]);
    const add = (s: Planet, next = 0) => {
      const index = (Math.max(0, s.face) + next) % Math.max(1, s.meanings.length);
      wanted.add(contacts.nextLine(s.char, s.meanings[index]));
    };
    near.forEach((s) => add(s));
    for (const s of near) if (s.meanings.length > 1) add(s, 1);
    this.queue = [];
    for (const text of wanted) {
      const buffer = this.ready.get(text);
      if (buffer) this.touch(text, buffer);
      else if (!this.pending.has(text) && (this.failed.get(text) ?? 0) <= performance.now()) this.queue.push(text);
    }
    this.pump(context);
  }

  say(hit: Hit) {
    this.stop();
    if (!soundOn() || isInactive()) return;
    const ticket = this.ticket;
    const context = readingContext();
    const speaker = (this.speaker = beginReading());
    if (!speaker) return;
    const done = () => {
      if (ticket === this.ticket) this.stop();
    };
    if (!context) {
      void speaker.say(url(hit.text)).then((clip) => {
        if (clip) clip.onended = done;
        else done();
      });
      return;
    }
    const deliver = (buffer?: AudioBuffer) => {
      if (ticket !== this.ticket) return;
      if (!buffer || !soundOn() || isInactive()) {
        done();
        return;
      }
      // Each planet keeps a small, repeatable pitch signature, even on shared lines.
      const rate = (hit.style === 'sleep' ? 0.98 : 1.035) + (hit.seed % 19) * 0.006;
      try {
        const clip = speaker.immediate(() => play(context, buffer, rate));
        if (clip) clip.onended = done;
        else done();
      } catch {
        done();
      }
    };
    const buffer = this.ready.get(hit.text);
    if (buffer) {
      deliver(buffer);
      return;
    }
    // A first visit on a slow connection must not start a stale line after the
    // player has moved on. Use a short voiced exclamation only on a cache miss.
    const backup = this.ready.get(fallback);
    const started = performance.now();
    const limit = backup ? 22 : 42;
    let spent = false;
    const finish = (audio?: AudioBuffer) => {
      if (spent) return;
      spent = true;
      clearTimeout(timer);
      deliver(performance.now() - started > limit ? backup : (audio ?? backup));
    };
    const timer = setTimeout(() => finish(), limit);
    if ((this.failed.get(hit.text) ?? 0) > started) finish();
    else void this.load(context, hit.text).then(finish);
  }

  stop() {
    this.ticket++;
    this.speaker?.stop();
    this.speaker = undefined;
  }
  reset() {
    this.stop();
    this.nextScan = 0;
    this.session++;
    this.queue = [];
    this.ready.clear();
    this.pending.clear();
    this.failed.clear();
  }
}
