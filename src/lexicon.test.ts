import { describe, expect, it } from 'vitest';
import {
  colors,
  wordRanks,
  parts,
  analyze,
  neighbors,
  first,
  waterSenses,
  senses,
  trees,
} from './lexicon';
import { words } from './words';
import science from './reader.json';
describe('말빛', () => {
  it('같은 문장 안에서 두 수상의 빛깔을 구분한다', () => {
    expect(analyze('수상 스키 대회에서 수상했어요.').map((h) => h.tones)).toEqual([
      [1, 0],
      [4, 8],
    ]);
    expect(analyze('수상')[0].ambiguous).toHaveLength(2);
    expect(analyze('수상한 사람')).toEqual([]);
  });
  it('앞뒤 단서가 없는 뜻은 남겨 두고 물과 잠을 구분한다', () => {
    expect(analyze('수면')[0].tones).toEqual([]);
    expect(analyze('수면 위로 물고기가 뛰어요.')[0].row?.[1]).toBe('물');
    expect(analyze('수면 시간이 부족해요.')[0].row?.[1]).toBe('자다');
  });
  it('한글 조합 중에는 낱말을 완성하지 않는다', () => {
    for (const t of ['ㅅ', '수', '수ㅁ', '수며', '수도꼭지', '할 수도 있어'])
      expect(analyze(t)).toEqual([]);
  });
  it('글자색 열 가지에서 흰색을 제외한다', () => {
    expect(new Set(colors).size).toBe(10);
    expect(waterSenses.map((s) => s.rank)).toEqual([1, 0, 2, 9, 9, 9, 4, 8, 9, 9]);
    expect(colors).not.toContain('#ffffff');
    for (const word of trees) expect(analyze(word)[0].tones[word.indexOf('수')]).toBe(9);
  });
  it('수상에서 수중까지 같은 뜻을 따라 처음으로 돌아온다', () => {
    let star = first;
    for (const word of ['수상', '상공', '공중', '수중']) {
      const next = neighbors(star)[0];
      expect(next.word[0]).toBe(word);
      star = next.to;
    }
    expect(star).toBe(first);
  });
  it('모든 길이 연결되며 두 글자 낱말마다 빛깔이 있다', () => {
    for (const row of words) {
      expect(row[0]).toHaveLength(2);
      for (const s of parts(row)) expect(colors[s.rank]).toBeTruthy();
    }
    for (const s of senses) expect(neighbors(s).length).toBeGreaterThan(0);
  });
  it('픽북 그림과 원문 구간이 맞고 식물 밖의 물은 표시하지 않는다', () => {
    for (const scene of science) {
      expect(scene.images).toHaveLength(scene.cueIndexes.length);
      for (const m of scene.marks) {
        expect(scene.text.slice(m.from, m.end)).toBe(m.word);
        const tones = wordRanks(m.word, m.hanja);
        expect(tones).toHaveLength(m.word.length);
        for (const [i, ch] of [...m.word].entries()) expect(tones[i] === -1).toBe(ch === ' ');
      }
    }
    const water = science[0].text.lastIndexOf('물');
    expect(science[0].marks.every((m) => water < m.from || water >= m.end)).toBe(true);
  });
});

it('자전과 공전의 전은 같은 색, 전구의 전은 다른 색이다', () => {
  const turn = analyze('자전')[0].tones[1];
  expect(turn).toEqual(analyze('공전')[0].tones[1]);
  expect(turn).not.toEqual(analyze('전구')[0].tones[0]);
});

it('말끝이 우연히 낱말과 겹치면 색을 입히지 않는다', () => {
  expect(analyze('조심해야 해. 떨어지진 않아. 결승선을 지나 이동해요.')).toEqual([]);
  expect(analyze('심해에서 지진이 났어요.').map((hit) => hit.word)).toEqual(['심해', '지진']);
});
it('알람과 날씨에서 기상의 뜻이 달라진다', () => {
  expect(analyze('기상')[0].ambiguous).toHaveLength(2);
  expect(analyze('기상 예보')[0].row?.[1]).toBe('기운');
  expect(analyze('알람을 듣고 기상했어.')[0].row?.[1]).toBe('일어나다');
});
