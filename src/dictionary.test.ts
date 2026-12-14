import { it, expect } from 'vitest';
import { dictionaryEntries, approved, feedVersion, publishedHun } from './malbitFeed';
import { valid } from './malbitSchema';
import { lookup } from './dictionary';
import { first, analyze, meaningsFor, parts, senses, wordRanks } from './lexicon';
import { reading } from './lesson';
import { compounds } from './compounds';
import { treeRoots } from './malbitKeys';
import { words } from './words';
import suggestions from './ranks.json';

it('첫 발행본의 460개 음과 3,574개 조합을 담고 수업의 351개 추천값과 일치한다', () => {
  const entries = Object.fromEntries(dictionaryEntries());
  expect(valid({ schema: 1, version: feedVersion(), entries })).toBe(true);
  expect(Object.keys(entries)).toHaveLength(3574);
  expect(new Set(Object.keys(entries).map((key) => key[0])).size).toBe(460);
  expect(Object.keys(suggestions.grades)).toHaveLength(351);
  for (const [key, grade] of Object.entries(suggestions.grades)) {
    expect(entries[key]?.grade, key).toBe(grade);
  }
  for (const s of senses) expect(s.rank + 1, s.id).toBe(approved(s.char, s.root)?.grade);
  expect(approved('진', '眞')).toEqual(approved('진', '真'));
  expect(publishedHun('비', '備')).toBe('갖출');
  expect(publishedHun('순', '瞬')).toBe('눈 깜짝일');
});
it('셈 수가 첫 등급이어도 첫 수업의 호수와 기록은 물 수에서 출발한다', () => {
  expect(first.id).toBe('수물');
  expect(meaningsFor('수')[0].root).toBe('數');
  const water = lookup('수').matches;
  expect(water).toHaveLength(48);
  expect(water.slice(0, 3).map(([k]) => k)).toEqual(['수數', '수水', '수手']);
  expect(water.slice(9).every(([, e]) => e.grade === 10)).toBe(true);
  expect(lookup('水').matches[0][0]).toBe('수水');
  expect(lookup('수상').cards.map((c) => c.roots)).toEqual(['水上', '受賞']);
  expect(lookup('사과').cards).toHaveLength(2);
  expect(lookup('수면').cards).toHaveLength(2);
});
it('같은 한자의 문맥별 풀이와 서로 다른 한자의 색을 구별한다', () => {
  const get = (word: string) => parts(words.find((w) => w[0] === word)!)[0];
  expect(get('공원').rank).toBe(0);
  expect(get('공동').rank).toBe(2);
  expect(get('공중').rank).toBe(get('공간').rank);
  expect(get('공중').displayGloss).toBe('하늘');
  expect(get('공간').displayGloss).toBe('빈 곳');
  expect(parts(words.find((w) => w[0] === '지구')!)[1].displayGloss).toBe('공');
});
it('긴 낱말은 타자와 수업 모두 한자 전체에 같은 색을 쓴다', () => {
  const roots = {
    ...treeRoots,
    ...Object.fromEntries(Object.entries(compounds).map(([w, [root]]) => [w, root])),
  };
  for (const [word, root] of Object.entries(roots)) {
    const tones = wordRanks(word, root);
    expect(tones.every((t) => t >= 0)).toBe(true);
    expect(reading(word)).toEqual(tones);
    expect(analyze(word + '을')[0].tones).toEqual(tones);
  }
  expect(wordRanks('이산화 탄소', '二酸化炭素')[3]).toBe(-1);
});
