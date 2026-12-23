'use strict';
// Keep the sound and the actual hanja together. 수水 and 수數 have separate clocks.
function gridCatalog(symbols) {
  const entries = new Map();
  function add(ids) {
    const key = ids.join('-');
    if (entries.has(key) || ids.length > 3 || !ids.length) return;
    if (
      !ids.every((id) => symbols[id] && /^[가-힣]$/.test(id[0]) && !!symbols[id][0])
    )
      return;
    const parts = ids.map((id) => ({ id, words: [symbols[id][0], id[0]] }));
    const word = ids.map((id) => id[0]).join('');
    const hint = parts.map((p) => p.words.join(' ')).join(' · ');
    entries.set(key, { key, word, parts, hint, tokens: parts.flatMap((p) => p.words) });
  }
  for (const id of ['수數', '수水', '목木', '중中', '온溫', '영泳', '교橋', '화火', '화花']) add([id]);
  for (const group of [
    '수數 학學',
    '수水 영泳 장場',
    '수水 중中',
    '수樹 목木 원園',
    '학學 교校',
    '수水 도道',
    '수首 도都',
    '화火 산山',
    '도圖 서書 관館',
  ])
    add(group.split(' '));
  for (const id of Object.keys(symbols)) add([id]);
  for (const row of Object.values(symbols)) {
    if (!row[3]) continue;
    const [word, hanja] = row[3].split(':');
    if (!/^[가-힣]{2,3}$/.test(word) || !hanja || [...hanja].length !== word.length) continue;
    add([...hanja].map((c, i) => word[i] + c));
  }
  return entries;
}
const tempos = [1000, 1000, 790, 640, 925, 690, 810, 545];
const sets = [
  ['수數', '수학 시간에 수를 세어 봐.', '수학'],
  ['수水', '수영장에서 헤엄을 쳐.', '수영장'],
  ['화火', '화재가 나서 불을 껐어.', '화재'],
  ['화花', '화분에 꽃이 활짝 피었어.', '화분'],
  ['수手', '수건으로 손을 닦아.', '수건'],
  ['수水', '수중 탐험을 하러 물에 들어가.', '수중'],
  ['화花', '꽃집에서 화환을 만들었어.', '화환'],
  ['화火', '불꽃이 튀어 화상을 입었어.', '화상'],
  ['수數', '구슬의 개수를 세어 봐.', '개수'],
  ['수手', '손으로 수화를 배웠어.', '수화'],
];
// Every round is rooted in an exact reading. For a sound without a second
// unambiguous meaning, the other buttons are distinct, familiar decoys.
function meaningChoices(id,bank,items){
  const target=items.get(id),used=new Set([target.words[0]]);
  const result=[target];
  const candidates=[...shuffled(bank.get(id[0])||[]),...['수水','화火','목木','우雨','수手'].map(x=>items.get(x))];
  for(const c of candidates){
    if(!c || used.has(c.words[0]) || c.words[0].length>5)continue;
    if(result.length===2&&c.id[0]!==id[0])break;
    result.push(c);used.add(c.words[0]);
    if(result.length>=3)break;
  }
  return shuffled(result);
}
// Play the chosen root on the first, fourth and last response. Contrast
// readings of the same syllable before introducing a different syllable.
function roundList(id,total,examples,explain,bank) {
  const scenes=root=>{
    const choices=sets.filter(s=>s[0]===root);
    const [word,at]=examples[root];
    if(!choices.some(s=>s[2]===word))
      choices.push([root,word+' · '+explain[root],word,at]);
    return shuffled(choices);
  };
  const focus=scenes(id);
  const near=shuffled(bank.get(id[0]).filter(p=>p.id!==id));
  const others=near.map(p=>scenes(p.id)[0]);
  if(!others.length) {
    const group=shuffled([...bank.values()].filter(list=>list.length>1))[0];
    others.push(...shuffled(group).map(p=>scenes(p.id)[0]));
  }
  let same=0, contrast=0;
  return Array.from({length:total},(_,i)=>i===0||i===3||i===total-1
    ?focus[same++%focus.length]:others[contrast++%others.length]);
}
function shuffled(items) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}
function tilesFor(entry) {
  const labels = new Set(entry.tokens);
  for (const extra of shuffled([
    '나무',
    '하늘',
    '꽃',
    '손',
    '불',
    '셈',
    '물',
    '눈',
    '비',
    '위',
    '수',
    '화',
    '중',
    '설',
    '영',
    '상',
    '우',
    '목',
    '작을',
    '가운데',
    '배울',
    '마당',
  ])) {
    if (labels.size === 9) break;
    labels.add(extra);
  }
  return shuffled([...labels]);
}
function hasEighthPair(score) {
  return /[0-4]{2}/.test(score + score[0]);
}
// A fixed clock, with four 4-bar phrases. Each digit marks a played
// scale degree on an eighth-note grid. The sixteen-bar performance shares
// its chart with capture, which loops it until the requested pairs are won.
const performanceBpm = (track, slow) => track.bpm * (slow ? .75 : 1);
const phrasesBySong = {
  '네온 롤러장':['3-4--3-1','0-2-3---','0--3--4-','2--1--0-'],
  '망고 파도':['2--3--4-','3--1--0-','0---2-3-','2--1--0-'],
  '달토끼 탐정':['0-1-3--1','0-1-2---','1--3--4-','3-2--0--'],
  '번개 질주':['0-3-4---','0--3--1-','0-2-4---','3--2--0-'],
  '구름 수족관':['2--3--4-','2--1--0-','0---2---','3--1--0-'],
  '여우 고개':['3--0--2-','4--1--0-','2--0--3-','4--1--0-'],
  '젤리 정글':['2-3--2--','0-2--4--','2--4--3-','1--2--0-'],
  '유성 기관차':['0-2-3-4-','3-2-1-0-','2-3-4-2-','1--3--0-'],
  '자정의 탱고':['0--1-3--','2--1--0-','3--2-1--','1--0----'],
  '새벽의 왕관':['2-3-4---','2-3-4---','4--3--2-','1-3--0--'],
  '달빛 드리블':['0--3--4-','1--3--2-','0-1--3--','2--1--0-'],
  '반디 오락실':['2--1-3--','4--3-1--','2-4--3--','1--2--0-'],
  '도깨비 장단':['0--3--1-','4--2--0-','0--3--4-','2--0----'],
};
function performanceScore(track) {
  const a=track.score.slice(0,8), b=track.score.slice(8);
  const [c,d,e,f]=phrasesBySong[track.name] || [b,a,b,'0---3---'];
  const space = line => line.split('').map((ch,i)=>i%4===0 ? ch : '-').join('');
  return [a,b,a,d, c,d,e,f, space(a),space(b),c,d, e,f,a,b].join('');
}
function beatChart(track, interval, firstSide = 0, slow = false, options = {}) {
  const chart = [], notes = [], pattern = performanceScore(track);
  const bars = options.bars || 16;
  // Give long utterances more room by omitting a cue, never by stretching
  // a beat. Leave room for the speech player's onset and max playback rate.
  const minGap = options.clip ? (options.clip / 1.34 + .018) * 1000 : 0;
  let lastTime = -Infinity;
  for (let step = -8; step < bars * 8; step++) {
    const index = step < 0 ? -1 : step % 16;
    const digit = step < 0 ? (step % 2 === 0 ? '0' : '-') : pattern[step % pattern.length];
    const note = {
      time: step * interval / 2, interval, step, index, bar: Math.floor(step / 8),
      side: null, pitch: 0, gap: 1,
    };
    chart.push(note);
    if (digit === '-' || (step >= 0 && note.time - lastTime < minGap)) continue;
    if (step >= 0) lastTime = note.time;
    note.ordinal = notes.length;
    note.side = (notes.length + firstSide) % 2;
    note.pitch = Number(digit);
    if (notes.length) notes.at(-1).gap = (step - notes.at(-1).step) / 2;
    notes.push(note);
  }
  // The last response ends on the sound, not on half a pair.
  if (notes.length % 2) notes.pop().side = null;
  const end = bars * 4 * interval;
  notes.at(-1).gap = Math.max(1, (end-notes.at(-1).time)/interval);
  setBeatWindows(notes, slow);
  return { chart, notes, end };
}

// Keep the spacing on either side independent: a fast double after this note
// must not force an earlier prompt for this note to be judged as a miss.
function setBeatWindows(notes, slow) {
  for (const n of notes) {
    if (n.judged) continue;
    const prev = notes[n.ordinal - 1];
    const next = notes[n.ordinal + 1];
    n.lead = prev ? Math.min(prev.interval, n.time - prev.time) : n.interval;
    n.early = Math.min(slow ? 395 : 330, n.lead * 0.47);
    n.late = Math.min(slow ? 325 : 260, (next ? next.time - n.time : n.interval) * 0.47);
    n.cue = Math.min(300, n.early - 8);
    n.perfect = Math.min(slow ? 112 : 76, Math.min(n.early, n.late) * 0.62);
  }
}

function perfectBeat(note, now) {
  return Math.abs(note.time - now) <= note.perfect;
}
