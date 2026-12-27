import { describe, expect, it } from 'vitest';
import { gameForReader, takeGame } from './starGame';

const query = '?start=1&from=playground';
const game = {
  uid:'family', child:'a'.repeat(32), title:'에어하키',
  path:'/playground/?game=boardgame&play=hockey', at:1000,
};
function store(value: string) {
  return { getItem: () => value, removeItem: () => { value = ''; } };
}
describe('놀이터 복귀', () => {
  it('같은 계정과 아이에게만 한 번 연결한다', () => {
    const tab = store(JSON.stringify(game));
    const ticket = takeGame(tab, query, 2000);
    expect(gameForReader(ticket, game.uid, game.child)).toEqual(game);
    expect(gameForReader(ticket, game.uid, 'b'.repeat(32))).toBeUndefined();
    expect(gameForReader(ticket, 'other', game.child)).toBeUndefined();
    expect(gameForReader(ticket, null)).toBeUndefined();
    expect(takeGame(tab, query, 2001)).toBeUndefined();
  });
  it('직접 입장, 오래된 기록과 잘못된 값은 무시한다', () => {
    for (const search of ['','?start=1','?from=playground','?start=1&from=ad'])
      expect(takeGame(store(JSON.stringify(game)), search, 2000)).toBeUndefined();
    for (const now of [999, 302000])
      expect(takeGame(store(JSON.stringify(game)), query, now)).toBeUndefined();
    expect(takeGame(store('not json'),query)).toBeUndefined();
    expect(takeGame({ getItem(){ throw Error('blocked'); }, removeItem(){} }, query)).toBeUndefined();
  });
  it('게임과 지역만 허용하고 외부 주소나 방 초대와 방장 권한은 전달하지 않는다', () => {
    const read = (path:string) => takeGame(store(JSON.stringify({ ...game, path })),query,2000);
    for (const id of ['dongne&pack=gyeongju','chimera','starlight','boardgame&play=chess','boardgame&play=janggi']) {
      const path = '/playground/?game=' + id;
      expect(read(path)?.path).toBe(path);
    }
    for (const path of ['//external.example','https://external.example','/playground/?game=catchhunter',
      game.path+'&room=123',game.path+'&role=host',game.path+'#join','/playground/?game=dongne&pack=../'])
      expect(read(path)).toBeUndefined();
  });
});
