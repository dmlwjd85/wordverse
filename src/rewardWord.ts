import { days, targetsAt, type Log } from './expedition';
import { reading } from './lesson';
import { wordRanks } from './lexicon';
import { teenDays } from './teenSchedule';
import { adultCalendar } from './generalTerms';
import { cultureCalendar } from './culture';

// Resolve from the lesson credited by the transaction, never a surface spelling
// or the next day displayed while a delayed save is completing.
export function rewardWord(key: string | undefined, log: Log) {
  if (!key || !/^[btac][1-9]\d{0,2}$/.test(key)) return;
  const index = Number(key.slice(1)) - 1;
  if (key[0] === 'b') {
    if (!days[index]) return;
    const target = targetsAt(index, log).at(-1);
    if (!target) return;
    return { word: target.split('/')[0], tones: () => reading(target) };
  }
  const term = (key[0] === 't' ? teenDays : key[0] === 'a' ? adultCalendar : cultureCalendar)[index];
  if (term) return { word: term.word, tones: () => wordRanks(term.word, term.roots) };
}
