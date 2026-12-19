import type { Hit } from './lexicon';
import { approved } from './malbitFeed';
import { recommend } from './school/recommend';

// Apply the context dictionary to free writing only. The original scene and
// journey rows are still the only source of stars and chapter advancement.
export function writingHits(text: string, lessons: Hit[]) {
  const added: Hit[] = [];
  for (const hit of recommend(text)) {
    const overlap = lessons.filter((t) => t.at < hit.end && t.at + t.word.length > hit.start);
    if (overlap.some((t) => t.tree || t.at < hit.start || t.at + t.word.length > hit.end)) continue;
    if (overlap.some((t) => t.row && t.word === hit.word) && !hit.clue) continue;
    const tones = Array<number>(hit.end - hit.start).fill(-1);
    if (hit.origin)
      hit.at.forEach((at, i) => {
        const root = hit.origin![i];
        if (root !== '·') tones[at - hit.start] = (approved(text[at], root)?.grade ?? 0) - 1;
      });
    added.push({ at: hit.start, word: text.slice(hit.start, hit.end), tones, provisional: hit.provisional });
  }
  const remaining = lessons.filter(
    (t) => !added.some((a) => a.at < t.at + t.word.length && t.at < a.at + a.word.length),
  );
  return [...remaining, ...added].sort((a, b) => a.at - b.at);
}
