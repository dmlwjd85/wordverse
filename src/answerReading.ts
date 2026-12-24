import { activityNow, cancelStudy, studyDelay } from './activity';
import { beginReading, prepareReadings, type Clip } from './ambience';
import type { Mission } from './expedition';
import { lessonText, readAloud, readingLinks, wordLinks } from './lesson';
import { audioFile, readingScript, readingsFor } from './readings';
import { btn, icon, lesson, make } from './ui';
import './answerReading.css';

export const READING_MS = 3000;
const recordings = import.meta.glob<string>('./reading-audio/*.mp3', {
  eager: true,
  import: 'default',
  query: '?url&no-inline',
});

// No request if a reviewed phrase has changed and has not been dubbed yet.
// The glob includes asset URLs only, never a child's answers or API credentials.
export function audioFor(text: string): string | undefined {
  return recordings['./reading-audio/' + audioFile(text)];
}

export function prepareAnswer(mission: Mission) {
  prepareReadings(readingScript(mission).flatMap((text) => audioFor(text) ?? []));
}

let cancel: (() => void) | undefined;
export function stopAnswerReading() {
  cancel?.();
  cancel = undefined;
}

export function answerReading(
  mission: Mission,
  ribbon: HTMLElement,
  pair: HTMLElement,
  example: HTMLElement,
  next: HTMLButtonElement,
  peek?: (at: number, anchor: HTMLElement) => void,
) {
  stopAnswerReading();
  next.disabled = true;
  next.setAttribute('aria-hidden', 'true');
  const parts = readingsFor(mission);
  const { hits } = lessonText(mission.discovery);
  const wholeLinks = wordLinks(hits, mission.target);
  const links = readingLinks(
    hits,
    parts.map((p) => p.sense),
  );
  const labels = parts.map(({ sense }, i) => {
    if (i) make(ribbon, 'span', 'reading-plus', '+');
    if (!peek) return lesson(make(ribbon, 'span', 'reading-part'), readAloud(sense));
    const b = btn(ribbon, 'reading-part', parts[i].text + ' 한자 보기', () =>
      peek(parts[i].index, b),
    );
    return lesson(b, readAloud(sense));
  });

  const slot = next.parentElement!;
  const hint = make(slot, 'span', 'read-together');
  const urls = readingScript(mission).map(audioFor);
  const speaker = urls.some(Boolean) ? beginReading() : undefined;
  icon(hint, speaker ? 'volume-2' : 'book-open');
  hint.append(speaker ? 'AI 합성 음성' : '같이 읽어 봐');

  function light(index: number) {
    const whole = index === parts.length;
    // Ink can be repainted by a dictionary update while this answer is open.
    links.forEach((link, i) => {
      example.children[i]?.classList.toggle(
        'reading-match',
        whole ? wholeLinks[i] : index >= 0 && link === index,
      );
    });
    labels.forEach((el, i) => {
      el.classList.toggle('reading-now', i === index);
    });
    Array.from(pair.children).forEach((rune, i) => {
      rune.classList.toggle('reading-now', whole || i === parts[index]?.index);
    });
  }
  const finish = () => {
    speaker?.stop();
    hint.remove();
    light(-1);
    next.removeAttribute('aria-hidden');
    next.disabled = false;
  };
  function cue(i: number) {
    if (!pair.isConnected) return stopAnswerReading();
    light(i);
    const url = urls[i];
    if (
      url &&
      speaker &&
      !pair.closest('#malbit-home')?.querySelector('dialog[open]:not(.hanja-sky,.little-story)')
    )
      return speaker.say(url);
  }
  light(0);
  const clear = readingTimer(urls.length, cue, stopAnswerReading);
  cancel = () => {
    clear();
    finish();
  };
}

// Each highlight has a minimum dwell time. A slow clip extends its own turn
// instead of being cut off by the next sound or the navigation button.
export function readingTimer(
  count: number,
  cue: (i: number) => Promise<Clip | undefined> | void,
  finish: () => void,
) {
  const start = activityNow();
  const slot = READING_MS / count;
  let cancelled = false;
  let job: number;

  function play(i: number) {
    const until = (i === 0 ? start : activityNow()) + slot;
    let settled = false;
    function advance() {
      if (cancelled || settled) return;
      settled = true;
      cancelStudy(job);
      const next = i + 1;
      const deadline = Math.max(until, activityNow() + 180);
      function release() {
        const remaining = deadline - activityNow();
        if (remaining > 0) job = studyDelay(release, Math.ceil(remaining));
        else if (next === count) finish();
        else play(next);
      }
      release();
    }
    const playback = cue(i);
    if (cancelled) return;
    if (!playback) return advance();

    // Neither a stalled request nor a lost media event may strand the child.
    job = studyDelay(advance, 2500);
    void playback.then((clip) => {
      if (!clip) return advance();
      if (cancelled || settled) return clip.stop();
      cancelStudy(job);
      job = studyDelay(advance, 2000);
      clip.onended = advance;
    }, advance);
  }

  // Leave room for the success chime before the first syllable.
  job = studyDelay(() => play(0), 140);
  return () => {
    cancelled = true;
    cancelStudy(job);
  };
}
