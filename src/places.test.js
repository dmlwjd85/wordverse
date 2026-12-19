import { illustrationFor } from './pictureHints';
import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { days, loadDay, orderMissions } from './expedition';
import { analyze } from './lexicon';
import { artFile, placeFor, places, viewFor, typedScene } from './places';
import { words } from './words';
import { sceneFile } from './picture';

const week = await Promise.all(days.map((_, i) => loadDay(i)));

describe('낱말의 풍경', () => {
  it('처음 고른 길을 따라 물 위나 물속에서 시작하고, 하늘에서 다시 잠수한다', () => {
    expect(orderMissions(week[0], false)[0].view).toBe('sail');
    expect(orderMissions(week[0], true)[0].view).toBe('reef');
    expect(
      orderMissions(week[1], false)
        .slice(0, 3)
        .map((m) => places[m.view].habitat),
    ).toEqual(['air', 'air', 'reef']);
  });
  it('같은 소리라도 뜻마다 다른 풍경을 보여 준다', () => {
    const backgrounds = (word) =>
      words.filter((w) => w[0] === word).map((w) => placeFor(w).habitat);
    expect(backgrounds('수상')).toEqual(['lake', 'prize']);
    expect(backgrounds('수면')).toEqual(['moon', 'bed']);
  });
  it('글을 쓰면 문장 속 단서에 따라 그림이 바뀌고 뜻이 모호하면 기다린다', () => {
    const scene = (text) => typedScene(text, analyze(text)).place;
    expect(scene('수상')).toBeUndefined();
    expect(scene('수상 택시')).toBe(places.ferry);
    expect(scene('수상 무대')).toBe(places.stage);
    expect(scene('수상 스키 대회에서 수상했어요.')).toBe(places.artPrize);
    expect(scene('수면 위에 꽃잎이 떠 있어요.')).toBe(places.petals);
    expect(scene('수면 시간이 부족해요.')).toBe(places.dream);
    expect(scene('수중 동굴')).toBe(places.cave);
    expect(scene('가로수')).toBe(places.lane);
    expect(scene('ㅅ')).toBeUndefined();
  });
  it('문장 문제는 처음에 그림을 감추고 기존 낱말 풍경은 뜻별로 구별한다', () => {
    for (const day of week) {
      const context = day.missions.filter((m) => m.sentence);
      expect(context).toHaveLength(1);
      const [m] = context;
      expect(m.view).toBeUndefined();
      expect(m.scene).toContain('□'.repeat(m.word.length));
      expect(m.scene).not.toContain(m.word);
      expect(m.choices[m.answer]).toBe('[' + m.target + ']');
      for (const [i, card] of day.missions.entries()) {
        if (day.id > 30 && i === 3) expect(card.view).toBeUndefined();
        if (!card.view) continue;
        expect(places[card.view]).toBeDefined();
        if (day.id > 30 && i !== 0)
          expect(places[card.view]).toBe(
            placeFor(words.find((w) => w[0] + '/' + w[1] === card.target)),
          );
      }
    }
    expect(viewFor('수도', '물')).toBe('letter188');
    expect(viewFor('수도', '머리')).not.toBe(viewFor('수도', '물'));
    expect(viewFor('전지', '전기')).toBe('panel81');
    expect(viewFor('편지', '소식')).toBeUndefined();
    expect(viewFor('수상', '알 수 없음')).toBeUndefined();
  });
  it('원화 190장과 연결된 소품의 파일을 모두 확인한다', () => {
    const scenes = Object.values(places);
    const images = new Set(scenes.filter((s) => s.frame != null).map((s) => sceneFile(s.frame)));
    expect(images.size).toBe(190);
    for (const image of images) expect(existsSync('public/' + image), image).toBe(true);
    const files = new Set(['jellyfish', 'coral']);
    for (const scene of scenes) {
      expect(scene?.description).toBeTruthy();
      for (const [name] of scene.features) files.add(name);
    }
    for (const name of files) expect(existsSync('public/' + artFile(name)), name).toBe(true);
  });
});

describe('무료 탐험의 그림 힌트', () => {
  it('99일 594문제에 검수한 그림이 있고 문장 문제는 처음에는 가려 둔다', () => {
    const first = week.slice(0, 99);
    expect(first.flatMap((d) => d.missions)).toHaveLength(594);
    for (const day of first) {
      for (const card of day.missions) {
        const hint = illustrationFor(day.id, card);
        const context = day.id + '일 차 ' + card.target;
        if (card.sentence || !card.view) expect(hint, context).toBeDefined();
        if (hint) {
          const [asset, description] = hint;
          expect(existsSync('public/' + asset), context).toBe(true);
          expect(description.length, context).toBeGreaterThan(5);
          expect(description, context).not.toContain(card.word);
        } else expect(places[card.view]?.frame, context).toBeDefined();
      }
    }
    for (const day of week.slice(99))
      for (const card of day.missions) expect(illustrationFor(day.id, card)).toBeUndefined();
  });
  it('같은 소리와 같은 뜻이라도 문장과 장면을 함께 맞춘다', () => {
    const scene = (day, step) => illustrationFor(day, week[day - 1].missions[step - 1])?.[0];
    expect(scene(2, 4)).toContain('mole');
    expect(scene(70, 3)).toContain('surface-train');
    expect(scene(98, 1)).toContain('sorry');
    expect(scene(98, 2)).toContain('apple-rabbit');
    expect(scene(99, 3)).toContain('bite');
    expect(scene(31, 4)).not.toEqual(scene(81, 6));
    expect(scene(29, 4)).not.toEqual(scene(29, 5));
  });
  it('93일 차 충돌은 낱말 단서처럼 우주에서 두 바위가 부딪히는 모습이다', () => {
    const card = week[92].missions.find((m) => m.target === '충돌/찌르다');
    expect(illustrationFor(93, card)).toEqual([
      'hints/collision.webp',
      expect.stringContaining('서로 쾅 부딪'),
      'orbit',
    ]);
  });
});
