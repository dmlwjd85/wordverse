import { describe, expect, it } from 'vitest';
import { chapters, days, definitionFor, loadDay } from './expedition';
import { lessonText, reading, wordRef, soundChoice } from './lesson';
import { colors, parts, senses } from './lexicon';
import { words } from './words';

const week = await Promise.all(days.map((_, i) => loadDay(i)));

describe('설명에서 뜻과 한자음 구분하기', () => {
  it('한 글자 보기에만 음과 뜻을 짝짓고 365일의 정답이 빈칸에 들어간다', () => {
    const [water] = week[0].missions;
    expect(water.choices.map((c) => soundChoice(c)?.gloss)).toEqual(['위', '속']);
    expect(soundChoice('[수상/물]')).toBeUndefined();
    expect(soundChoice('물')).toBeUndefined();
    for (const day of week)
      for (const m of day.missions) {
        if (!m.choices.some((c) => /^\[.\//.test(c))) continue;
        for (const option of m.choices) {
          const choice = soundChoice(option)!;
          expect(choice.gloss).toBeTruthy();
          expect(lessonText(option).hits[0].tones).toEqual([choice.sense.rank]);
        }
        const gap = m.prompt.indexOf('?');
        if (gap >= 0) expect(soundChoice(m.choices[m.answer])?.sense).toBe(m.stars[gap]);
      }
  });
  it('물 수에 위 상을 더할 때 뜻과 조사에는 색을 입히지 않는다', () => {
    const { text, hits } = lessonText(week[0].missions[0].discovery);
    expect(text).toBe('물 수에 위 상을 이으면 수상! 물 위를 달리는 수상 택시도 있어.');
    expect(hits.map((h) => [h.at, h.word, h.tones])).toEqual([
      [2, '수', [1]],
      [7, '상', [0]],
      [14, '수상', [1, 0]],
      [27, '수상', [1, 0]],
    ]);
  });
  it('한 문장 안에서도 물 위와 상 받기의 두 수상을 따로 표시한다', () => {
    const m = week[4].missions[5];
    for (const source of [m.scene, m.discovery, week[4].speak]) {
      expect(lessonText(source).hits.map((h) => h.tones)).toEqual([
        [1, 0],
        [4, 8],
      ]);
    }
    expect(lessonText(week[4].missions[1].discovery).hits[0].tones).toEqual([9, 2]);
    expect(lessonText(week[6].missions[4].discovery).hits.map((h) => h.tones)).toEqual([
      [5, 1, 9],
      [5],
      [0],
    ]);
  });
  it('일반 문장에 섞인 같은 소리와 문법 표현은 그대로 둔다', () => {
    expect(lessonText(week[2].missions[4].scene).hits).toEqual([]);
    expect(lessonText(week[2].missions[2].scene).hits).toEqual([]);
    expect(lessonText(week[5].speak).hits.map((h) => h.tones)).toEqual([[9]]);
    expect(lessonText('할 수 있어. 물을 마셔.').hits).toEqual([]);
  });
  it('모든 설명과 지도에서 사용하는 음의 뜻이 명확하고 표시용 기호가 남지 않는다', () => {
    expect(() => reading('수상')).toThrow();
    for (const row of words)
      expect(lessonText(wordRef(row)).hits[0].tones).toEqual(parts(row).map((s) => s.rank));
    for (const s of senses) expect(reading(s.char + '/' + s.id.slice(1))).toEqual([s.rank]);
    for (const day of week) {
      const fields = [day.speak];
      for (const m of day.missions) {
        const tones = reading(m.target);
        expect(tones).toHaveLength(m.word.length);
        if (m.word.length === 2) expect(tones).toEqual(m.stars.map((star) => star.rank));
        fields.push(m.scene, m.ask, m.clue, m.discovery, ...m.choices);
        expect(lessonText(m.discovery).hits.length).toBeGreaterThan(0);
      }
      for (const field of fields) {
        const { text, hits } = lessonText(field);
        expect(text).not.toMatch(/[\[\]]/);
        for (const hit of hits) {
          expect(text.slice(hit.at, hit.at + hit.tones.length)).toBe(hit.word);
          for (const tone of hit.tones) expect(colors[tone]).toBeTruthy();
        }
      }
    }
  });
});

describe('첫 두 장의 문장 문제', () => {
  const cards = week.map((day) => day.missions.find((m) => m.sentence)!);
  const first = cards.slice(0, chapters[1].end);

  it('하루 한 장면씩 짧게 읽고, 단서와 같은 풀이로 완성된 문장을 읽는다', () => {
    const scenes = new Set<string>();
    for (const m of first) {
      const { text } = lessonText(m.scene);
      scenes.add(text);
      expect(text.length).toBeLessThanOrEqual(30);
      expect(text.split(/\s+/).length).toBeLessThanOrEqual(8);
      expect(text.match(/□+/g)).toEqual(['□'.repeat(m.word.length)]);
      expect(m.clue).not.toContain(m.word);
      expect(m.clue.length).toBeLessThanOrEqual(20);
      expect(lessonText(m.discovery).text).toBe(
        m.word + ' · ' + m.clue + '\n' + text.replace(/□+/, m.word),
      );
    }
    expect(scenes.size).toBe(first.length);
  });

  it('처음 만나는 말의 쉬운 단서가 이후 장의 같은 낱말에 섞이지 않는다', () => {
    expect(first[0].scene).toContain('물속에서 찰칵!');
    expect(first[8].scene).toBe('바위도 돌도 모두 □□이야.');
    for (const m of cards.slice(first.length)) expect(m.clue).toBe(definitionFor(m.target));
  });
});
