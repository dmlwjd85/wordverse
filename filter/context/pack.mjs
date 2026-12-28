// 사전 엔진 원본 + 문맥 자료 → 확장 프로그램이 쓰는 네 파일
//   engine.js        사전 엔진. 옛 순위표를 빼고 글자 색 표를 채웠다
//   engine-lite.js   글자 색과 표시만 맡는 가벼운 판 (수업 화면·웹페이지 안에서 쓴다)
//   context.js       글 전체를 보고 뜻을 고르는 문맥 엔진
//   context-data.js  문맥 엔진이 배운 자료
import { readFileSync } from 'node:fs';

/** 소스 속 `…` 덩어리를 차례로 찾는다 */
function* literals(s) {
  let i = 0;
  for (;;) {
    const a = s.indexOf('`', i);
    if (a < 0) return;
    let b = a + 1;
    while (b < s.length && s[b] !== '`') b += s[b] === '\\' ? 2 : 1;
    yield [a, b + 1];
    i = b + 1;
  }
}
const escape = t => t.replaceAll('\\', '\\\\').replaceAll('`', '\\`').replaceAll('${', '\\${');

function swap(source, change) {
  let out = '', last = 0;
  for (const [a, b] of literals(source)) {
    if (b - a < 3000) continue;
    const next = change(source.slice(a + 1, b - 1), source.slice(Math.max(0, a - 40), a));
    if (next === undefined) continue;
    out += source.slice(last, a) + '`' + next + '`';
    last = b;
  }
  return out + source.slice(last);
}
const value = raw => JSON.parse((0, eval)('`' + raw + '`'));
const empty = v => Array.isArray(v) ? [] : v && typeof v === 'object' ? {} : v;

export function engine(source, pairs) {
  let ranks = 0, colours = 0;
  const out = swap(source, (raw, before) => {
    if (raw.startsWith('{"vocab":[')) {
      ranks++;
      return '{"vocab":[],"vectors":"","idf":[],"centers":"","profiles":{},"trees":[],"bias":0,"stats":{}}';
    }
    if (before.endsWith('entries:JSON.parse(')) {
      colours++;
      const all = value(raw);
      for (const k in pairs) all[k] ??= pairs[k];
      return escape(JSON.stringify(all));
    }
  });
  if (ranks > 1 || colours !== 1) throw Error('사전 엔진의 모양이 예상과 다릅니다.');
  return out;
}
export function lite(source) {
  // 사전이 없으면 손댈 낱말도 없다
  let bare = source;
  for (const [a, b] of [['of at){let a=B[e];', 'of[]){let a=B[e];'], ['H.유리[1]=H.유리[1].map(', '[].map('],
    ['Object.entries(se))for(', 'Object.entries({}))for('], ['be(H);var xt', 'var xt']]) {
    if (!bare.includes(a)) throw Error('사전 엔진의 모양이 예상과 다릅니다. ' + a);
    bare = bare.replace(a, b);
  }
  return swap(bare, (raw, before) => {
    if (before.endsWith('entries:JSON.parse(') || !raw.trimStart().startsWith('{')) return;
    let v;
    try { v = value(raw); } catch { return; }
    return escape(JSON.stringify(Object.fromEntries(Object.entries(v).map(([k, x]) => [k, x && typeof x === 'object' && Object.keys(v).length < 40 ? empty(x) : undefined]))));
  });
}
export function bundle(dir) {
  const strip = t => t.replace(/^import .*\r?\n/gm, '').replace(/^export /gm, '');
  const code = ['context.js', 'signs.js', 'reader.js', 'glue.js'].map(f => strip(readFileSync(new URL(f, dir), 'utf8'))).join('\n');
  return ';(()=>{\n\'use strict\'\n' + code + '\nconst data=globalThis.__bichumContext\ndelete globalThis.__bichumContext\nif(data&&globalThis.Bichum&&!globalThis.Bichum.page)connect(globalThis.Bichum,data)\n})()\n';
}
export const wrap = json => 'globalThis.__bichumContext=JSON.parse(`' + escape(json) + '`)\n';
/** 자료 출처와 이용 조건을 보여 주는 쪽 */
export const notice = text => '<!doctype html><html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>비춤 필터 · 자료 출처와 이용 조건</title><style>body{max-width:46rem;margin:2.5rem auto;padding:0 1.2rem;font:15px/1.75 "Malgun Gothic",sans-serif;color:#22303c;background:#fbfcfd}pre{white-space:pre-wrap;overflow-wrap:anywhere;font:inherit}</style><pre>'
  + text.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c])) + '</pre></html>\n';
