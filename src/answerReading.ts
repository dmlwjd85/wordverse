import { activityNow, cancelStudy, studyDelay } from './activity';
import { beginReading, prepareReadings } from './ambience';
import type { Mission } from './expedition';
import { lessonText, readAloud, readingLinks } from './lesson';
import { audioFile, readingsFor } from './readings';
import { icon, lesson, make } from './ui';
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
  prepareReadings(readingsFor(mission).flatMap(({ text }) => audioFor(text) ?? []));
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
) {
  stopAnswerReading();
  next.disabled = true;
  next.setAttribute('aria-hidden', 'true');
  const parts = readingsFor(mission);
  const links = readingLinks(
    lessonText(mission.discovery).hits,
    parts.map((p) => p.sense),
  );
  const labels = parts.map(({ sense }, i) => {
    if (i) make(ribbon, 'span', 'reading-plus', '+');
    return lesson(make(ribbon, 'span', 'reading-part'), readAloud(sense));
  });

  const slot = next.parentElement!;
  const hint = make(slot, 'span', 'read-together');
  const urls = parts.map((p) => audioFor(p.text));
  const speaker = urls.every(Boolean) ? beginReading() : undefined;
  icon(hint, speaker ? 'volume-2' : 'book-open');
  hint.append(speaker ? 'AI 합성 음성' : '같이 읽어 봐');

  function light(index: number) {
    // Ink can be repainted by a dictionary update while this answer is open.
    links.forEach((link, i) => {
      example.children[i]?.classList.toggle('reading-match', index >= 0 && link === index);
    });
    labels.forEach((el, i) => {
      el.classList.toggle('reading-now', i === index);
      pair.children[parts[i].index]?.classList.toggle('reading-now', i === index);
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
    if (url && speaker && !pair.closest('#malbit-home')?.querySelector('dialog[open]'))
      void speaker.say(url);
  }
  light(0);
  const clear = readingTimer(parts.length, cue, stopAnswerReading);
  cancel = () => {
    clear();
    finish();
  };
}

// The last scheduled delay can fire just before the boundary when the browser
// rounds fractional milliseconds. Never enable a button before 3 active seconds.
export function readingTimer(count: number, cue: (i: number) => void, finish: () => void) {
  const jobs: number[] = [];
  const start = activityNow();
  for (let i = 0; i < count; i++) {
    // Leave room for the success chime before the first syllable.
    jobs.push(studyDelay(() => cue(i), i === 0 ? 140 : (i * READING_MS) / count));
  }
  function release() {
    const remaining = READING_MS - (activityNow() - start);
    if (remaining > 0) jobs.push(studyDelay(release, Math.ceil(remaining)));
    else finish();
  }
  jobs.push(studyDelay(release, READING_MS));
  return () => {
    for (const id of jobs) cancelStudy(id);
  };
}
