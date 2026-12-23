import { it, expect } from 'vitest';
import { publishedHun, approved, dictionaryEntries } from './malbitFeed';
import rows from './shortHun.json';
import { shortHun } from './shortHun';
import { part } from './school';

it('shows short labels without altering original roots, grades or revised entries', () => {
  const entries = dictionaryEntries();
  for(const [key,[before,after]] of Object.entries(rows)){
    expect(approved(key[0],key[1])?.hun,key).toBe(before);
    expect(publishedHun(key[0],key[1]),key).toBe(after);
    expect(after.length).toBeLessThanOrEqual(3);
    expect(shortHun(key,'검수됨')).toBe('검수됨');
    expect(entries.filter(([k])=>k[0]===key[0]&&publishedHun(k[0],k[1])===after),key).toHaveLength(1);
  }
  expect(publishedHun('수','水')).toBe('물');
  expect(publishedHun('수','數')).toBe('셈');
});
it('keeps different meanings of the same root in context',()=>{
  expect(publishedHun('리','利','銳利')).toBe('날카로울');
  expect(part('리','利','有利')?.meaning).toBe('이로울');
  expect(part('리','利','銳利')?.meaning).toBe('날카로울');
  expect(part('공','公','公園')?.meaning).toBe('공공');
  expect(part('공','公','公平')?.meaning).toBe('공평할');
  expect(part('구','球','野球')?.meaning).toBe('공');
  expect(part('권','券','乘車券')?.meaning).toBe('표');
});
