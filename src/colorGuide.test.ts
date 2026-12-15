import { it, expect } from 'vitest';
import { tierExamples, colorNames } from './colorGuide';
import { colors } from './lexicon';
import { dictionaryEntries, publishedHun } from './malbitFeed';
import { lessonText } from './lesson';

it('색 안내의 열 단계는 현재 사전의 수 예시와 일치한다', () => {
  expect(colorNames).toHaveLength(10);
  expect(colorNames.slice(-2)).toEqual(['은빛', '금빛']);
  expect(colors.length).toBe(colorNames.length);
  const examples = tierExamples();
  expect(examples).toHaveLength(10);
  examples.forEach((hun, i) => {
    expect(hun).toBeTruthy();
    expect(
      dictionaryEntries().some(
        ([key, entry]) =>
          key[0] === '수' && entry.grade === i + 1 && publishedHun('수', key[1]) === hun,
      ),
    ).toBe(true);
  });
});
it('세 가지 연습에서 문맥을 구분하고 한자어만 칠한다', () => {
  const first = lessonText('[수영/물]을 할 수 있어요.');
  expect(first.hits).toHaveLength(1);
  const [swim, math, underwater] = lessonText('[수영/물] [수학/셈] [수중/물]').hits;
  expect(swim.tones[0]).toEqual(underwater.tones[0]);
  expect(swim.tones[0]).not.toEqual(math.tones[0]);
  const [ski, award] = lessonText('[수상/물] 스키 대회에서 [수상/받다]했어요.').hits;
  expect(ski.tones).not.toEqual(award.tones);
});
