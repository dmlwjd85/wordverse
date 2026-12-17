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
describe('비춤', () => {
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
  it('픽쳐북 그림과 원문 구간이 맞고 식물 밖의 물은 표시하지 않는다', () => {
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

it('귀에 붙은 조사와 집으로 돌아가는 귀가를 구분한다', () => {
  for (const text of [
    '토끼의 두 귀가 아래로 축 처졌어.',
    '내 귀가 아파.',
    '귀가 길어.',
    '귀가 쫑긋 섰어.',
    '까마귀가 울고 잎사귀가 흔들려.',
    '당나귀가 풀을 먹어.',
    '토끼의 두 귀가',
  ])
    expect(
      analyze(text).filter((h) => h.word === '귀가'),
      text,
    ).toEqual([]);
  for (const text of ['귀가', '학교에서 귀가했어.', '귀가 시간', '무사히 귀가', '귀가 후에 씻자.'])
    expect(analyze(text).find((h) => h.word === '귀가')?.row?.[1], text).toBe('돌아가다');
  const mixed = '귀가 아파서 일찍 귀가했어.';
  expect(
    analyze(mixed)
      .filter((h) => h.word === '귀가')
      .map((h) => h.at),
  ).toEqual([mixed.lastIndexOf('귀가')]);
});

it('조사, 어미, 다른 낱말의 일부는 칠하지 않고 해당 한자어는 남긴다', () => {
  for (const [fragment, word, phrase] of [
    ['단서가 보여.', '서가', '도서관 서가에 책이 있어.'],
    ['엄마가 화가 났어.', '화가', '화가가 그림을 그려.'],
    ['알아볼지도 몰라.', '지도', '보물지도를 펼쳤어.'],
    ['눈을 만지면 녹아.', '지면', '지면에 닿았어.'],
    ['눈꽃이라고도 해.', '고도', '고도를 높여.'],
    ['배를 타고 이동해.', '동해', '동해에 해가 떠.'],
    ['머리가 아파도', '파도', '큰 파도가 밀려와.'],
    ['도시락을 싸자.', '도시', '도시의 불빛'],
    ['빵을 사서 먹어.', '사서', '사서 선생님'],
    ['일기 예보를 봤어.', '일기', '일기를 썼어.'],
    ['비상구', '비상', '독수리의 비상'],
    ['자전거', '자전', '지구는 자전해.'],
    ['돈이 모자라요.', '모자', '모자를 써.'],
  ]) {
    expect(
      analyze(fragment).some((h) => h.word === word),
      fragment,
    ).toBe(false);
    expect(
      analyze(phrase).some((h) => h.word === word && h.row),
      phrase,
    ).toBe(true);
  }
});

it('같은 소리는 가까운 문맥에 따라 한 문장 안에서도 다르게 읽는다', () => {
  for (const [line, word, expected] of [
    ['빨간 사과 하나를 주며 사과했어.', '사과', ['모래', '사과하다']],
    ['아침에 기상하고 기상 정보를 봤어.', '기상', ['일어나다', '기운']],
    ['앞의 수상은 물 위, 뒤의 수상은 상을 받는 일이야.', '수상', ['물', '받다']],
  ] as const) {
    expect(
      analyze(line)
        .filter((h) => h.word === word)
        .map((h) => h.row?.[1]),
    ).toEqual(expected);
  }
  expect(analyze('친구에게 사과하나 봐.')[0].row?.[1]).toBe('사과하다');
});
