import { expect, it } from 'vitest';
import { hunterBag } from './hunterBag';

const rows = [['수水',1,2,0,1,2,[],4],['수數',0,0,0,0,0,[],5],['영泳',0,0,2,2,0,[],0]];
const album = JSON.stringify({v:1,rows,seen:{}});
it('only counts captured cards and reads the correct reset generation', async()=>{
  const expected = {kinds:2,catches:5};
  const old = {catchHunterBagV1:album};
  expect(await hunterBag(old,false)).toEqual(expected);
  expect(await hunterBag(old,true)).toEqual({kinds:0,catches:0});
  expect(await hunterBag({catchHunterMasterV1:album},false)).toEqual({kinds:0,catches:0});
  const zipped = new Blob([album]).stream().pipeThrough(new CompressionStream('gzip'));
  const bytes = new Uint8Array(await new Response(zipped).arrayBuffer());
  const encoded = 'gz:'+btoa(String.fromCharCode(...bytes));
  expect(await hunterBag({...old,catchHunterBagV1:'broken',catchHunterBagV2:encoded},true)).toEqual(expected);
});
it('does not report a broken album as an empty collection',async()=>{
  for(const value of ['gz:bad','oops',JSON.stringify({v:1,rows:rows.concat(rows)}),JSON.stringify({v:2,rows})])
    expect(await hunterBag({catchHunterBagV1:value},false)).toBeNull();
});
