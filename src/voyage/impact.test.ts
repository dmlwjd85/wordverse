import { describe, expect, it } from 'vitest';
import { ContactLog, impactFor, planetLines, styles, type Face } from './impact';
import { themeFor } from './theme';
import dictionary from '../malbitInitial.json';

const water: Face = { root: '水', theme: 'water', color: '#ff852d', gloss: '물' };
const number: Face = { ...water, root: '數', gloss: '셈' };

describe('글자 행성에 콩!', () => {
  it('gives every dictionary planet an individual greeting', () => {
    const chars = [...new Set(Object.keys(dictionary.entries).map((key) => key[0]))];
    expect(Object.keys(planetLines).sort()).toEqual(chars.sort());
    expect(new Set(Object.values(planetLines)).size).toBe(chars.length);
    expect(Object.values(planetLines).every((text) => text.trim().length > 0)).toBe(true);
  });

  it('covers the whole dictionary and cycles through distinct lines on repeat visits', () => {
    const missing: string[] = [];
    for (const [key, entry] of Object.entries(dictionary.entries)) {
      const gloss = String(entry[0]);
      const face = { ...water, root: key.slice(1), gloss, theme: themeFor(gloss) };
      const sequence = Array.from({ length: 4 }, (_, i) => impactFor(key[0], face, i));
      if (
        sequence.some((hit) => !styles[hit.style] || !hit.text || !hit.sound) ||
        new Set(sequence.map((h) => h.text)).size !== 4
      )
        missing.push(key);
    }
    expect(missing).toEqual([]);
  });

  it('takes the exact meaning shown at impact even when the theme matches', () => {
    expect(impactFor('수', water, 0).style).toBe('splash');
    expect(impactFor('수', number, 0).style).toBe('count');
    expect(impactFor('화', { ...water, root: '花' }, 0).style).toBe('petals');
    expect(impactFor('화', { ...water, root: '火' }, 0).style).toBe('flame');
    const sleeping = impactFor('수', undefined, 0);
    expect(sleeping.style).toBe('sleep');
    expect(sleeping.text).not.toBe(impactFor('수', water, 0).text);
  });

  it('does not spam while pushing against a star and remembers each face separately', () => {
    const log = new ContactLog();
    const first = log.enter('수', water, 0);
    expect(first).toBeDefined();
    log.leave('수');
    expect(log.enter('수', water, 0.15)).toBeUndefined();
    expect(log.enter('수', water, 4)).toBeUndefined();
    log.leave('수');
    expect(log.enter('수', number, 5)).toEqual(impactFor('수', number, 0));
    expect(log.enter('수', water, 9)).toBeUndefined();
    log.leave('수');
    expect(log.enter('수', water, 10)).toEqual(impactFor('수', water, 1));
    log.clear();
    expect(log.enter('수', water, 0)).toEqual(first);
  });
});
