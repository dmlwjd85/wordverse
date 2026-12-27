import { expect, it } from 'vitest';
import { days, loadDay, readLog } from './expedition';
import { reading } from './lesson';
import { rewardWord } from './rewardWord';
import { teenDays } from './teenSchedule';
import { adultCalendar } from './generalTerms';
import { cultureCalendar } from './culture';
import { wordRanks } from './lexicon';

const log = readLog(null);
it('365일의 마지막 문제와 동일한 낱말 및 뜻별 색을 사용한다', async () => {
  for (const i of days.keys()) {
    const last = (await loadDay(i)).missions.at(-1)!;
    const term = rewardWord('b'+(i+1), log)!;
    expect(term.word).toBe(last.word);
    expect(term.tones()).toEqual(reading(last.target));
  }
}, 30000);
it('청소년, 성인, 교양편은 수업의 원래 한자로 색을 정한다', () => {
  for (const [id, course] of [['t',teenDays],['a',adultCalendar],['c',cultureCalendar]] as const)
    course.forEach(({ word, roots },i) => {
      const term = rewardWord(id+(i+1),log)!;
      expect(term.word).toBe(word);
      expect(term.tones()).toEqual(wordRanks(word,roots));
    });
});
it('근거가 없는 적립에 임의의 단어를 붙이지 않는다', () => {
  for (const key of [undefined, 'daily', 'b0', 'b999','b1,b2'])
    expect(rewardWord(key,log)).toBeUndefined();
});
