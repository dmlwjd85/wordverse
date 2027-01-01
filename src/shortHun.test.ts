import { it, expect } from 'vitest';
import { publishedHun, approved, dictionaryEntries } from './malbitFeed';
import { valid } from './malbitSchema';
import { shortHun } from './shortHun';
import { part } from './school';

it('keeps distinct labels per reading, including variants and older Korean words', () => {
  const used = new Set<string>();
  const entries = dictionaryEntries();
  for (const [key, value] of entries) {
    const label = publishedHun(key[0], key[1]);
    expect(label, key).toBe(value.hun);
    expect(used.has(key[0] + label), key).toBe(false);
    used.add(key[0] + label);
    expect(shortHun(key, '검수됨')).toBe('검수됨');
  }
  expect(used.size).toBe(3574);
  expect(approved('박','拍')).toMatchObject({hun:'손뼉 칠',grade:3});
  expect(approved('박','搏')).toMatchObject({hun:'뛸',grade:8});
  expect(publishedHun('세','稅')).toBe('구실(세금)');
  for (const hun of ['구실(세금','구실()','구실)세금(','(세금)','구실( )','가'.repeat(37)]) {
    expect(valid({schema:1,version:2,entries:{세稅:{hun,grade:1,color:'#FF716E'}}})).toBe(false);
  }
});
it('keeps different meanings of the same root in context',()=>{
  expect(publishedHun('리','利','銳利')).toBe('날카로울');
  expect(part('리','利','有利')?.meaning).toBe('이로울');
  expect(part('리','利','銳利')?.meaning).toBe('날카로울');
  expect(part('공','公','公園')?.meaning).toBe('공공');
  expect(part('공','公','公平')?.meaning).toBe('공변될(공평할)');
  expect(part('구','球','野球')?.meaning).toBe('공');
  expect(part('권','券','乘車券')?.meaning).toBe('엄쪽(나눠 가진 증표)');
});
