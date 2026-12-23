'use strict';
const $ = (selector) => document.querySelector(selector);
const toneOf = (id) => D.palette[D.symbols[id][1] - 1];
const lookup = new Map(phrases.map(p=>[p.id,p]));
const homophones = new Map();
for(const p of phrases){
  if(!homophones.has(p.id[0]))homophones.set(p.id[0],[]);
  homophones.get(p.id[0]).push(p);
}
const byId = id=>lookup.get(id);
const query = new URLSearchParams(location.search);
const catching = globalThis.bichumGame && window !== parent && query.get('catch') === '1';
function beatScope() {
  if (!globalThis.bichumGame) return '';
  try { return sessionStorage.getItem('bichum.beat.scope') || 'guest.'; } catch { return 'guest.'; }
}
const beatOwner = beatScope();
const beatStorage = sessionStorage.getItem('ch.session') === '1' || beatOwner==='guest.' || beatOwner.startsWith('preview.') ? sessionStorage : localStorage;
const beatKey = key => 'bichum.beat.' + (key === 'silent' ? '' : beatOwner) + key;
function checkAccess() {
  if (globalThis.bichumGame) return beatOwner === beatScope();
  try {
    const profile = JSON.parse(localStorage.getItem('hunt.review.1.member') || 'null');
    if (profile && (profile.blocked || !profile.paid)) {
      location.replace('prism.html#play');
      return false;
    }
  } catch {
    /* A missing local profile uses the same demo defaults as the lake. */
  }
  return true;
}
window.addEventListener('storage', (e) => {
  if (e.key === 'hunt.review.1.member') checkAccess();
  if (e.key === 'bichum.beat.silent') {
    silent = e.newValue === 'true';
    if (silent) band.stop();
    else if (status === 'playing') enableSound();
    readyLabel();
  }
});
window.addEventListener('pageshow', () => {
  checkAccess();
  silent = memory.read('silent') === 'true';
  readyLabel();
});
const modes = ['beat', 'grid', 'match'];
const memory = {
  read(key) {
    try {
      return (key==='silent'?localStorage:beatStorage).getItem(beatKey(key));
    } catch {
      return null;
    }
  },
  write(key, value) {
    try {
      (key==='silent'?localStorage:beatStorage).setItem(beatKey(key), value);
    } catch {}
  },
};
let game = query.get('game')==='random' ? modes[Math.floor(Math.random()*modes.length)] : modes.includes(query.get('game')) ? query.get('game') : 'beat';
// Each hunter hears the new set once across their first ten rhythm catches.
// A retry keeps its song. All 37 songs stay available in the practice room.
const featured = moodSongs;
const setKey = 'ten-moods';
const debut = Math.max(0, Number(memory.read(setKey)) || 0);
function pickTrack() {
  if (catching && game === 'beat' && featured[debut]) return featured[debut];
  if (catching || query.get('game') === 'random') return tracks[Math.floor(Math.random()*tracks.length)];
  return tracks[0];
}
let phrase = byId(query.get('pair')) || phrases[0],
  track = pickTrack();
let earlyHits=0,lateHits=0;
let speakNotes = memory.read('speakNotes') !== 'off', audioTimer;

let silent = memory.read('silent') === 'true',
  slow = false;
let status = 'ready',
  score = 0,
  combo = 0,
  best = 0,
  perfect = 0,
  side = 0,
  goal = 16;
let chart = [],
  notes = [],
  startAt,
  interval,
  advance,
  display,
  frame = 0,
  misses = 0;
let match,
  lock = false,
  errors = 0;
let hunter = catching ? query.get('hunter') : memory.read('hunter') || 'both';
let danceTime = 0,
  danceKind = '',
  lastPose = '';
const hunters = ['bomi', 'haru', 'both'];
function changeHunter(name) {
  hunter = hunters.includes(name) ? name : 'both';
  document.body.dataset.hunter = hunter;
  if (!catching) memory.write('hunter', hunter);
  document
    .querySelectorAll('button[data-hunter]')
    .forEach((b) => b.setAttribute('aria-pressed', b.dataset.hunter === hunter));
}
function pose(b, h) {
  const key = b + ':' + h;
  if (key === lastPose) return;
  lastPose = key;
  for (const [id, cell] of [
    ['bomi', b + 8],
    ['haru', h],
  ]) {
    const sprite = $('#' + id);
    sprite.style.backgroundPosition =
      ((cell % 4) * 100) / 3 + '% ' + (Math.floor(cell / 4) * 100) / 3 + '%';
  }
}
function dance(kind = '') {
  const now = performance.now();
  if (kind) {
    danceKind = kind;
    danceTime = now;
  }
  const t = (now - danceTime) / (game==='beat' ? interval : Math.min(interval || 500, 580));
  const special = danceKind === 'special' || danceKind === 'finish';
  if (reduce.matches) {
    if (!kind) return;
    pose(danceKind === 'miss' ? 5 : special ? 7 : 4, danceKind === 'miss' ? 5 : special ? 15 : 4);
    return;
  }
  if (special && t < 1.65) {
    const i = Math.min(7, Math.floor((t * 8) / 1.65));
    const steps =
      danceKind === 'finish'
        ? [8, 9, 10, 10, 11, 13, 14, 15]
        : combo % 8 === 0
          ? [12, 13, 14, 7, 7, 8, 4, 15]
          : [6, 8, 9, 10, 10, 11, 12, 15];
    pose([6, 6, 7, 7, 7, 4, 2, 4][i], steps[i]);
  } else if (danceKind === 'miss' && t < 0.68) pose(5, 5);
  else if (danceKind === 'hit' && t < 0.36) pose(4, 4);
  else if (game === 'beat' && status === 'playing') {
    const n = ((chart[display - 1]?.step ?? 0) + 8) % 8;
    pose([1, 0, 2, 0, 3, 0, 2, 0][n], [1, 2, 3, 2, 12, 2, 1, 0][n]);
  } else if (status === 'done') pose(7, 15);
  else pose(0, 0);
  if ((game !== 'beat' || status === 'done') && kind) {
    const token = danceTime;
    function animate() {
      if (token !== danceTime) return;
      dance();
      if (performance.now() - token < 1200) requestAnimationFrame(animate);
    }
    requestAnimationFrame(animate);
  }
}
function grantBonus() {
  if (!checkAccess()) return '저장할 수 없어.';
  if (beatOwner.startsWith('preview.')) return '마스터 체험 · 기록은 그대로!';
  const key = 'hunt.review.1.beats-gift-' + beatOwner + phrase.id;
  try {
    const before = Number(beatStorage.getItem(key));
    beatStorage.setItem(key, String(Number.isSafeInteger(before) && before > 0 ? before + 1 : 1));
    const got = JSON.parse(beatStorage.getItem('hunt.review.1.prism-stars-v1' + (beatOwner ? '.' + beatOwner.slice(0,-1) : '')) || '{}')[phrase.id];
    return phrase.words.join(' ') + ' · ' + (got ? '도감 성장 +1점' : '첫 포획 때 성장 +1점');
  } catch {
    return '보너스를 저장할 수 없어.';
  }
}

const reduce = matchMedia('(prefers-reduced-motion: reduce)');

const entries = gridCatalog(D.symbols);
let grid = entries.get(query.get('pair')) || entries.get('수數');
if(game==='grid')phrase=byId(grid.parts[0].id)||phrase;
// A catch plays one letter. Grid and beat require two successful inputs
// (meaning, then sound). In match, a correct fourth beat completes a pair.
const tapsPerPair = () => game === 'match' ? 1 : 2;
const pairGoal = () => goal / tapsPerPair();
const completedPairs = () => Math.floor(score / tapsPerPair());
let gridStart, splitStart, elapsed, splitElapsed, gridBest, previousTime, gridRecords;
let tileMisses = 0;
let roundAt, roundNext, cue, nextStroke, playlist, retry, choiceIndex = -1;
let pendingGrid,
  cueHold = 0,
  activeWord = -1,
  finishedAt = 0;
const target = $('.target'),
  letter = $('#letter'),
  reaction = $('#reaction'),
  matchRing = $('#matchRing'),
  beatRing = $('#beatRing');
// The outer edge must fit even on a short landscape screen or with one dancer.
const arena = $('.arena');
let launchScale = 3;
const sizeRing = new ResizeObserver(() => {
  const diameter = Math.min(arena.clientWidth * 0.89, arena.clientHeight * 0.88);
  launchScale = Math.max(1, diameter / target.getBoundingClientRect().width);
  beatRing.style.setProperty('--launch', launchScale);
});
sizeRing.observe(arena);
sizeRing.observe(target);
const put = (selector, value) => {
  $(selector).textContent = value;
};
const setTip = (tip, detail = '') => {
  put('#tip', tip);
  put('#detail', detail);
};
const pairLabel = (p) => p.words.join(' ');
const seconds = (ms) => (ms > 0 ? (ms / 1000).toFixed(2) + '초' : '첫 도전');
const readTime = (key) => Number(memory.read('grid.best.' + key)) || 0;
function recordTime(key, time) {
  const old = readTime(key);
  const ms = Math.max(1, Math.round(time));
  if (old && old <= ms) return false;
  memory.write('grid.best.' + key, ms);
  return readTime(key) === ms;
}
function flash(el, cls) {
  el.classList.remove(cls);
  void el.offsetWidth;
  el.classList.add(cls);
}
function readyLabel() {
  document.body.dataset.game = game;
  document.body.dataset.status = status;
  $('#quiet').setAttribute('aria-pressed', String(silent));
  $('#quiet').title = silent ? '소리와 진동 켜기' : '소리와 진동 끄기';
  const label = {
    ready: '시작하기',
    playing: '박자에 맞춰 누르기',
    paused: '이어 하기',
    done: catching ? '포획 성공!' : '한 번 더',
  }[status];
  put('#play', label);
  $('#drum').setAttribute('aria-label', track.instrument + ' · ' + label);
  $('#selection').disabled = catching || status === 'playing';
  document
    .querySelectorAll('nav button')
    .forEach((b) => b.setAttribute('aria-pressed', b.dataset.game === game));
}
function colorWord(text, color, tag = 'span') {
  const el = document.createElement(tag);
  el.textContent = text;
  if (color) el.style.color = color;
  return el;
}
function showWord(word, color = 'var(--gold)') {
  letter.textContent = word;
  letter.style.color = color;
  letter.dataset.size = Math.min(3, word.length);
  letter.classList.toggle('wideWord',word.length>3);
}
function say(word, bad = false) {
  reaction.classList.remove('pulseDots');
  reaction.textContent = word;
  reaction.classList.toggle('bad', bad);
  flash(reaction, 'pop');
}
function makePower() {
  const svg = $('#energy');
  svg.replaceChildren();
  for (let i = 0; i < goal; i++) {
    const arc = document.createElementNS(svg.namespaceURI, 'circle');
    arc.setAttribute('r', 50);
    arc.setAttribute('cx', 56);
    arc.setAttribute('cy', 56);
    arc.setAttribute('pathLength', goal);
    arc.setAttribute('stroke-dasharray', `0.77 ${goal - 0.77}`);
    arc.setAttribute('transform', `rotate(${(360 * (i + 0.115)) / goal - 90} 56 56)`);
    svg.append(arc);
  }
  drawPower();
}
function drawPower() {
  const svg = $('#energy');
  [...svg.children].forEach((el, i) => el.classList.toggle('full', i < score));
  const progress = catching ? completedPairs() + ' / ' + pairGoal() : score + ' / ' + goal;
  svg.setAttribute('aria-label', (catching ? '완성한 뜻과 음 ' : '모은 빛 ') + progress);
  put('#count', progress);
  if (catching) {
    const rail = $('nav');
    rail.style.setProperty('--step', (100 / pairGoal()) + '%');
    rail.style.setProperty('--charge', (100 * score / goal) + '%');
    rail.dataset.progress = progress + '회';
  }
  put('#combo', combo ? combo + ' 콤보' : '');
  target.classList.toggle('hot', combo >= 4);
  target.classList.toggle('fire', combo >= 8);
  if (combo) flash($('#combo'), 'pop');
}
function resetRings() {
  matchRing.style.opacity = 0;
  beatRing.style.removeProperty('transform');
  target.classList.remove('near', 'incoming', 'tapCue', 'onTime');
}
let songEnd = 0;
function beatInterval() {
  return 60000 / performanceBpm(track, slow);
}
function prepareSong() {
  interval = beatInterval();
  const clip = globalThis.HunterVoice ? Math.max(...phrase.words.map(w=>speechIndex[w][2])) : 0;
  ({ chart, notes, end:songEnd } = beatChart(track, interval, 0, slow, {clip, bars:catching ? 80 : 16}));
  if (!catching) goal = notes.length - 4;
}
function showTempo() {
  const bpm = performanceBpm(track, slow);
  put('#selection', `${track.name} · ${track.instrument}  ${bpm} BPM`);
}
function stop() {
  clearInterval(audioTimer);
  cancelAnimationFrame(frame);
  band.stop();
  danceTime = 0;
  danceKind = '';
  resetRings();
}
function reset() {
  stop();
  status = 'ready';
  changeHunter(hunter);
  pose(0, 0);
  earlyHits=lateHits=0;
  score = combo = best = perfect = errors = misses = side = elapsed = splitElapsed = 0;
  interval = 500;
  goal = catching ? Number(query.get('goal')) : game === 'match' ? tempos.length : game === 'grid' && grid.parts.length === 3 ? 18 : 16;
  retry = false;
  lock = false;
  cueHold = 0;
  activeWord = -1;
  $('#recap').hidden = true;
  $('#recap').replaceChildren();
  $('#sentence').replaceChildren();
  $('#tiles').replaceChildren();
  $('#choices').replaceChildren();
  if (game === 'beat') {
    prepareSong();
    drawChart();
  }
  makePower();
  readyLabel();
  say('');
  $('#burst').classList.remove('fly');
  $('#spectrum').dataset.layers = 0;
  $('#choices').classList.remove('go', 'bounce');
  $('#sentence').classList.remove('lengthy');
  $('.glass').classList.remove('pulse');
  if (game === 'beat') {
    const index = Object.keys(parts).indexOf(track.instrument);
    $('#instrument').style.backgroundPosition = `${((index % 4) * 100) / 3}% ${index > 3 ? 100 : 0}%`;
    showTempo();
    showWord('', 'white');
    letter.dataset.size = 2;
    letter.classList.toggle('wideWord',phrase.words[0].length > 2);
    letter.append(
      colorWord(phrase.words[0], 'var(--aqua)'),
      colorWord(phrase.words[1], toneOf(phrase.id)),
    );
    say('두 원이 겹치면 톡!');
    const bestLine = !catching && highScore() ? '최고 ' + highScore().toLocaleString('ko-KR') + '점 · ' : '';
    setTip(catching ? `뜻과 음을 번갈아 ${pairGoal()}회!` : '아래 악기를 눌러 시작해 봐!', bestLine + `${goal}번 올 퍼펙트면 성장 +1점`);
  } else if (game === 'grid') {
    put('#selection', grid.parts.length === 1 ? grid.hint : grid.word);
    previousTime = readTime('run.' + grid.key);
    gridRecords = new Set();
    gridBest = 0;
    drawTiles();
    gridNext();
    setTip(
      '빛나는 글자부터 차례로 찾아봐!',
      catching ? `뜻 → 음을 한 쌍으로 ${pairGoal()}회!` : previousTime ? '최고 기록  ' + seconds(previousTime) : '첫 기록을 세워 봐!',
    );
  } else {
    const first = sets.find(([id]) => id === phrase.id) || sets[0];
    playlist = globalThis.bichumGame ? roundList(phrase.id,goal,examplesByRoot,easy,homophones)
      : [first, ...shuffled(sets.filter((item) => item !== first))].slice(0, goal);
    if (catching) {
      const scenes = playlist.filter(([id]) => id === phrase.id);
      playlist = Array.from({length: goal}, (_, i) => scenes[i % scenes.length]);
    }
    put('#selection', '같은 소리 · ' + (slow ? '천천히' : '변하는 박자'));
    matchQuestion();
    showWord(match[0][0], 'white');
    say('준비!');
    setTip('북을 세 번 치면 네 차례!', '다음 박에 알맞은 뜻을 눌러 봐.');
  }
}
async function enableSound() {
  if (silent) return;
  globalThis.HunterVoice?.warm(game === 'grid' ? grid.tokens : phrase.words);
  const ok = await band.open();
  if (status !== 'playing' || silent) {
    band.stop();
    return;
  }
  if (!ok) {
    silent = true;
    readyLabel();
  }
}
function start() {
  if (!checkAccess() || status === 'playing' || (catching && status === 'done')) return;
  if (status === 'done') reset();

  const resume = status === 'paused';
  status = 'playing';
  misses = 0;
  readyLabel();
  enableSound();
  const now = performance.now();
  if (game === 'beat') {
    // Resume from the next unplayed note after a fresh, on-tempo count-in.
    const cursor = resume ? notes.find(n=>n.step>=0 && !n.judged)?.step ?? 0 : 0;
    if (resume) {
      if (catching && !cursor && notes.at(-1).judged) prepareSong();
      for (let i=0; i<8; i++) chart[i] = {...chart[i], time:(cursor+i-8)*interval/2};
    }
    advance = display = 0;
    startAt = now + 250 + (4 - cursor/2)*interval;
    cueHold = -Infinity;
    audioTimer = setInterval(() => {
      if (status==='playing' && game==='beat') queueAudio(performance.now()-startAt);
    }, 48);
    activeWord = -1;
    setTip('금빛으로 겹칠 때 악기를 눌러 봐', '노래에 맞춰 한 음씩 연주해 봐!');
    showWord('준비');
    say('');
  } else if (game === 'grid') {
    gridStart = now - elapsed;
    splitStart = now - splitElapsed;
    gridNext();
    say('시작!');
  } else {
    retry = false;
    beginRound(now);
  }
  frame = requestAnimationFrame(tick);
}
function pause() {
  if (status !== 'playing') return;
  if (game === 'beat' && !catching && notes.at(-1).judged) return finish();
  if (game === 'grid') {
    elapsed = performance.now() - gridStart;
    splitElapsed = performance.now() - splitStart;
  }
  stop();
  $('#choices').classList.remove('go');
  status = 'paused';
  readyLabel();
  pose(0, 0);
  showWord('Ⅱ');
  say('잠깐 쉬기');
  setTip('모은 빛은 그대로야', '아래를 눌러 이어서 놀자!');
}
function scored(isPerfect = false, spoken = null, part = 0) {
  score++;
  combo++;
  misses = 0;
  best = Math.max(best, combo);
  if (isPerfect) perfect++;
  drawPower();
  if (danceKind !== 'special' || performance.now() - danceTime > Math.min(580, interval) * 1.3)
    dance(combo % 4 === 0 ? 'special' : 'hit');
  flash(letter, 'land');
  flash($('#burst'), 'fly');
  if (!silent) {
    if (game !== 'beat') band.feedback(true, combo, spoken, part, game === 'match', catching);
    navigator.vibrate?.(combo % 4 === 0 ? [14, 22, 22] : 12);
  }
}
function missed(text, el) {
  errors++;
  combo = 0;
  dance('miss');
  drawPower();
  say(text, true);
  if (el) flash(el, 'oops');
  if (!silent) band.feedback(false, 0);
}
function recordKey() {
  return ['concert', track.name, phrase.id, slow ? 75 : 100].join('.');
}
function highScore() {
  return Math.min(100000, Math.max(0, Number(memory.read(recordKey())) || 0));
}
function concertResult(bonus) {
  // Perfect = 100%, Good = 70%. Deduct a quarter note per stray tap.
  const stray = Math.max(0, errors - (goal - score));
  const points = Math.max(0, Math.round(100000 * (perfect + .7 * (score - perfect) - .25 * stray) / goal));
  const rank = points === 100000 ? 'S+' : points >= 93000 ? 'S' : points >= 82000 ? 'A' : points >= 65000 ? 'B' : 'C';
  const previous = highScore();
  const canWrite = checkAccess() && !beatOwner.startsWith('preview.');
  if (canWrite && points > previous) memory.write(recordKey(), String(points));
  const top = highScore();
  const heading = points === 100000 ? '올 퍼펙트!' : best === goal && !errors ? '풀 콤보!' : '연주 끝!';
  put('#combo', heading);
  showWord(rank, 'var(--gold)');
  put('#count', '');
  say(points.toLocaleString('ko-KR') + '점');
  const bars = Array.from({length:16}, () => ({weight:0, total:0}));
  for (const n of notes) {
    if (n.step < 0) continue;
    bars[n.bar].total++;
    bars[n.bar].weight += n.hit === 2 ? 1 : n.hit === 1 ? .7 : 0;
  }
  let weak = -1, least = 1;
  const recap = $('#recap');
  recap.hidden = false;
  const timeline = document.createElement('div');
  timeline.className = 'timingMap';
  timeline.setAttribute('role','img');
  timeline.setAttribute('aria-label','첫 마디부터 마지막 마디까지의 정확도');
  bars.forEach(({weight,total},i) => {
    const rate = total ? weight / total : 1;
    const bar = document.createElement('i');
    bar.style.height = (17 + rate * 83) + '%';
    bar.className = !total ? 'rest' : rate === 1 ? 'gold' : rate < .7 ? 'miss' : '';
    if (rate < least) { least = rate; weak = i; }
    timeline.append(bar);
  });
  const record = !canWrite ? '체험 연주' : top > previous ? '새 최고 기록!' : top ? '최고 ' + top.toLocaleString('ko-KR') + '점' : '다시 도전!';
  const tip = stray > 2 ? '빈 박은 쉬어 가자!' : earlyHits > lateHits ? '살짝 기다렸다 톡!' : lateHits ? '조금 더 일찍 톡!' : '금빛에 맞춰 톡!';
  setTip(record, '퍼펙트 ' + perfect + ' / ' + goal + '   ·   최고 ' + best + '콤보');
  const advice = document.createElement('div');
  advice.className = 'advice';
  advice.textContent = bonus || (weak >= 0 ? (weak + 1) + '마디에서 ' + tip : tip);
  const a = document.createElement('a');
  a.href = 'prism.html?album&root=' + encodeURIComponent(phrase.id) + '#play';
  a.textContent = '내 도감 보기';
  const btn = document.createElement('button');
  btn.className = 'nextSong';
  btn.textContent = '다음 곡 ›';
  btn.onclick = () => {
    track = tracks[(tracks.indexOf(track) + 1) % tracks.length];
    reset();
  };
  recap.append(timeline, advice, a, btn);
}

function finish(message) {
  finishedAt = performance.now();
  clearInterval(audioTimer);
  cancelAnimationFrame(frame);
  status = 'done';
  readyLabel();
  resetRings();
  dance('finish');
  if (catching) {
    say('포획 성공!');
    setTip('빛을 다 모았어!', pairLabel(phrase) + ' · ' + completedPairs() + '회');
    if (!silent) band.finish(game==='beat' ? track : null);
    const result = { id: phrase.id, pairs: completedPairs(), mode: game, score, errors, perfect };
    const hold = game === 'match' && !silent ? matchHold() :
      game==='beat' && speakNotes && !silent ? Math.max(650,speechIndex[phrase.words[1]][2]*1000+90) : 650;
    if (checkAccess()) {
      if (game === 'beat' && track === featured[debut]) memory.write(setKey, String(debut + 1));
      parent.CatchChallenge.finish(window, result, hold);
    } else parent.CatchChallenge.leave(window);
    return;
  }
  const flawless = game === 'beat' && perfect === goal && !errors;
  const bonus = flawless ? grantBonus() : '';
  if (game === 'beat') concertResult(bonus);
  else {
    say('성공!');
    setTip(message || '별빛 충전 완료!', `최고 ${best}콤보`);
  }
  if (game !== 'beat' && globalThis.bichumGame) {
    const a=document.createElement('a');
    a.href='prism.html?album&root='+encodeURIComponent(phrase.id)+'#play';
    a.textContent='내 도감 보기';
    $('#recap').hidden=false;$('#recap').append(a);
  }
  if (!silent) {
    band.finish(game==='beat' ? track : null);
    navigator.vibrate?.([24, 28, 48]);
  }
}
function tick(now) {
  if (status !== 'playing') return;
  if (game === 'beat') beatTick(performance.now() - startAt);
  if (game === 'grid') gridTick(now);
  if (game === 'match') matchTick(now);
  if (status === 'playing') frame = requestAnimationFrame(tick);
}

// One moving circle, even on eighth notes. If the last tap came late,
// start the next circle at full size and still land on the original downbeat.
function showApproach(note, now) {
  const remaining = note.time - now;
  if (remaining < -note.perfect) {
    if (target.classList.contains('tapCue')) say('');
    if (target.classList.contains('incoming')) resetRings();
    return;
  }
  note.flight ??= Math.max(1, remaining);
  const exact = perfectBeat(note, now);
  // The edges touch at the start of the perfect window. The two circles
  // coincide on the beat, then stay locked for the rest of the window.
  const approach = Math.max(0, remaining - note.perfect) / Math.max(1, note.flight - note.perfect);
  const settle = Math.max(0, Math.min(1, remaining / note.perfect));
  const contact = Math.min(0.1, launchScale - 1);
  const scale = 1 + (launchScale - 1 - contact) * approach + contact * settle;
  target.classList.add('incoming');
  // The prompt gives the player time to react. Only the gold rim marks
  // the perfect timing window. Taps are accepted throughout both cues.
  if (remaining <= note.cue && !target.classList.contains('tapCue')) {
    say('곧!');
    target.classList.add('tapCue');
  }
  if(exact&&!target.classList.contains('onTime'))say('톡!');
  target.classList.toggle('onTime', exact);
  beatRing.style.transform = `scale(${scale})`;
}
function nextSyllable(note) {
  // Missing a note never consumes the pending half of a catch pair.
  if (catching) note.side = score % 2;
  const pair = phrase;
  showWord(pair.words[note.side], note.side ? toneOf(pair.id) : 'var(--aqua)');
  activeWord = note.ordinal;
}
// One line of upcoming notes under the main target. Positions are always
// derived from the same grid as the sound, including during muted play.
const songRail = $('#scoreRail');
const beatDots = Array.from({length:14}, () => songRail.appendChild(document.createElement('i')));
let lastStep = -100, lastSection = -1;
function drawChart() {
  lastStep=-100;
  lastSection=-1;
  $('#spectrum').dataset.layers='0';
  const theme = tracks.indexOf(track)%5;
  document.body.dataset.tone = theme;
  document.body.style.setProperty('--pulse-time',interval+'ms');
}
function visualizeSong(now) {
  const step = now * 2 / interval;
  const active = Math.floor(step);
  if (lastStep!==active) {
    lastStep=active;
    if (active%2===0) {
      flash($('.arena'),'downbeat');
      $('#spectrum').dataset.layers=Math.min(3,Math.floor(combo/4));
    }
    const section=Math.max(0,Math.floor(active/32))%4;
    if (section!==lastSection) {
      lastSection=section;
      put('#phase',catching?'포획 연주':['첫 소절','주고받기','간주','피날레'][section]);
      flash($('#phase'),'pop');
    }
    put('#barPosition',catching ? completedPairs()+' / '+pairGoal()+' 쌍' : (Math.max(0,Math.floor(step/8))+1)+' / 16 마디');
  }
  const first = catching && notes.find(n => n.step >= 0 && !n.judged);
  for (let i=0;i<beatDots.length;i++) {
    const pos=active-3+i, n=chart[pos+8], el=beatDots[i];
    const left = (pos-step)*8+25;
    el.style.left=left+'%';
    if (!n || n.step<0 || left<0 || left>100 || n.time < chart[0].time+interval*4-.01) {
      el.hidden=true;
      continue;
    }
    el.hidden=false;
    const sound = first ? (score + n.ordinal - first.ordinal) % 2 : n.side;
    const cls = (n.side===null ? (pos%2 ? 'half' : 'tick') :
      n.hit===-1?'out':n.hit?'played':sound?'sound':'meaning') + (pos%8===0?' bar':'');
    if (el.className!==cls) el.className=cls;
  }
}

function queueAudio(now) {
  while (advance < chart.length && chart[advance].time - now < 290) {
    const n = chart[advance++];
    if (n.step>=0 && n.time < chart[0].time + 4*interval - .01) continue;
    if (!silent && n.time >= now - 70)
      band.schedule(track, n, (n.time - now) / 1000, n.interval / 1000, combo);
  }
}
function beatTick(now) {
  if (!catching && now >= songEnd) {
    for (const n of notes) if (n.step >= 0 && !n.judged) { n.judged = true; errors++; }
    return finish();
  }
  queueAudio(now);
  visualizeSong(now);
  while (display < chart.length && chart[display].time <= now) {
    const n = chart[display++];
    if (n.side === null || n.judged || now - n.time > 120) continue;
    if (n.step < 0) {
      showWord(String(-n.step / 2));
      say('준비');
      flash(letter, 'land');
      if (n.step === -2) setTip('금빛으로 겹칠 때 악기를 눌러 봐');
    }
  }
  let next;
  for (const n of notes) {
    if (n.step < 0 || n.judged) continue;
    if (now - n.time > n.late) {
      n.hit = -1;
      n.judged = true;
      resetRings();
      missed('늦었어!');
      if ((++misses >= 10 && n !== notes.at(-1)) || (catching && n === notes.at(-1))) return pause();
      continue;
    }
    if (n.time - now <= n.lead) next = n;
    break;
  }
  if (next) {
    if (next.ordinal !== activeWord && now >= cueHold && next.time - now < next.lead * 0.7) {
      nextSyllable(next);
      if (!reaction.classList.contains('bad')) say('');
    }
    showApproach(next, now);
  } else if (target.classList.contains('incoming')) resetRings();
  dance();
}
function beatTap(now) {
  const offset = now - startAt;
  const n = notes.find(
    (x) => x.step >= 0 && !x.judged && offset >= x.time - x.early && offset <= x.time + x.late,
  );
  if (!n) {
    if (!catching && notes.at(-1).judged) return;
    if (offset >= 0) missed('‘톡!’을 기다려 봐');
    else if (offset >= -interval) say('아직이야!', true);
    return;
  }
  n.judged = true;
  resetRings();
  nextSyllable(n);
  side = 1 - n.side;
  const exact = perfectBeat(n, offset);
  n.hit = exact ? 2 : 1;
  if(!exact){if(offset<n.time)earlyHits++;else lateHits++}
  const sung = phrase;
  scored(exact);
  const gap = (notes[n.ordinal + 1]?.time ?? n.time + n.interval) - n.time;
  cueHold = Math.min(offset + 390, n.time + gap * 0.48);
  if (!silent) band.strike(track,n,sung,combo,interval/1000,(n.time-offset)/1000,speakNotes);
  flash($('#drum'),'played');
  say(exact ? '퍼펙트!' : offset < n.time ? '살짝 빨라!' : '살짝 늦어!');
  $('#spectrum').dataset.layers = Math.floor(score / 4);
  setTip(exact ? '' : offset < n.time ? '다음은 조금 더 기다려 봐' : '다음은 조금만 더 빨리!');
  flash($('#spectrum'), 'jump');
  if (catching && score === goal) finish();
}
function makeKey(text) {
  const b = document.createElement('button');
  b.textContent = text;
  b.dataset.size = Math.min(3,text.length);
  if(text.length>3)b.classList.add('longKey');
  return b;
}
function drawTiles() {
  const board = $('#tiles');
  board.replaceChildren();
  for (const text of tilesFor(grid)) {
    const b = makeKey(text);
    b.dataset.tile = text;
    board.append(b);
  }
}
function gridPart() {
  return grid.parts[Math.floor(score / 2) % grid.parts.length];
}
function gridNext() {
  const p = gridPart();
  tileMisses = 0;
  $('#tiles .traceKey')?.classList.remove('traceKey');
  side = score % 2;
  showWord(p.words[side], side ? toneOf(p.id) : 'var(--aqua)');
  const partIndex = grid.parts.indexOf(p);
  const row = $('#sentence');
  row.classList.toggle('lengthy',grid.tokens.join('').length>9);
  row.replaceChildren();
  for (const [i, item] of grid.parts.entries()) {
    const label = colorWord('', '', i === partIndex ? 'strong' : 'span');
    item.words.forEach((word, index) => {
      const hit = partIndex === i && side === index;
      label.append(colorWord(word, index ? toneOf(item.id) : 'white', hit ? 'u' : 'span'));
    });
    row.append(label);
  }
  gridBest = readTime(p.id);
  if (status === 'playing')
    put('#detail', pairLabel(p) + '  ·  ' + (gridBest ? '최고 ' + seconds(gridBest) : '첫 도전'));
}
function gridTick(now) {
  const value = '⏱ ' + (Math.max(0, now - gridStart) / 1000).toFixed(1) + '초';
  if ($('#tip').textContent !== value) put('#tip', value);
}
function gridTap(b, now) {
  const p = gridPart();
  if (b.dataset.tile !== p.words[side]) {
    missed('한 번 더!', b);
    if (++tileMisses >= 2) {
      const key = [...$('#tiles').children].find(tile => tile.dataset.tile === p.words[side]);
      key?.classList.add('traceKey');
    }
    return;
  }
  flash(b, 'hit');
  scored(false, byId(p.id), side);
  if(combo%5===0) { dance('special'); flash(arena,'chainFlash'); }
  say(combo % 4 === 0 ? '신난다!' : '좋아!');
  if (side === 1) {
    if (checkAccess() && recordTime(p.id, now - splitStart)) {
      gridRecords.add(p.id);
      say('새 기록!');
    }
    splitStart = now;
  }
  if (score === goal) {
    if (catching) return finish();
    const ms = now - gridStart;
    const pb = recordTime('run.' + grid.key, ms);
    finish((pb ? '신기록! ' : '완주! ') + seconds(ms));
    put('#detail', '최고 ' + seconds(readTime('run.' + grid.key)) + ' · ' + best + '콤보');
    const row = $('#recap');
    row.hidden = false;
    for (const id of new Set(grid.parts.map((p) => p.id))) {
      const pair = grid.parts.find((p) => p.id === id);
      row.append(
        colorWord(
          pairLabel(pair) + ' ' + seconds(readTime(id)),
          gridRecords.has(id) ? 'var(--gold)' : 'white',
        ),
      );
    }
    return;
  }
  if (score % grid.tokens.length === 0) drawTiles();
  gridNext();
}
function matchQuestion() {
  const same = choiceIndex === score && $('#choices').childElementCount > 0;
  match = playlist[score];
  const [id, text, word] = match,
    offset = text.indexOf(word) + (match[3]??word.indexOf(id[0]));
  $('#sentence').replaceChildren(
    text.slice(0, offset),
    colorWord(id[0], null, 'mark'),
    text.slice(offset + 1),
  );
  if (!silent && status === 'playing') globalThis.HunterVoice?.warm(byId(id).words);
  if (same) {
    for (const button of $('#choices').children) button.classList.remove('oops', 'hit');
    return;
  }
  choiceIndex = score;
  const buttons = meaningChoices(id,homophones,lookup).map((p) => {
    const b = makeKey(p.words[0]);
    b.dataset.meaning = p.id;
    return b;
  });
  $('#choices').replaceChildren(...buttons);
  $('#sentence').classList.toggle('lengthy',text.length>23);
}
function beginRound(now) {
  matchQuestion();
  lock = false;
  cue = -1;
  nextStroke = 0;
  $('#choices').classList.remove('go');
  danceTime = 0;
  danceKind = '';
  interval = tempos[score] * (slow ? 1.25 : 1);
  roundAt = now + Math.min(650, interval * 0.64);
  showWord(match[0][0], 'white');
  pose(0, 0);
  say('준비');
  resetRings();
  setTip(
    retry
      ? '다시 한번!'
      : score === 0
        ? '북소리를 잘 들어 봐!'
        : tempos[score] === tempos[score - 1]
          ? '한 번 더!'
          : tempos[score] < tempos[score - 1]
            ? '더 빠르게!'
            : '느리게!',
    '네 번째 박에 뜻을 골라 봐.',
  );
}
const tolerance = () => Math.min(345, interval * 0.37);
function lightMatchBeat(index) {
  reaction.classList.remove('bad');
  reaction.classList.add('pulseDots');
  reaction.replaceChildren();
  for (let j = 0; j < 4; j++) {
    const dot = document.createElement('i');
    if (j <= index) dot.classList.add('lit');
    reaction.append(dot);
  }
  flash(reaction, 'pop');
}
function matchTick(now) {
  if (lock) {
    if (now > roundNext) beginRound(now);
    return;
  }
  // Quantize the three cues to the same absolute clock as the tap window.
  // Rendering can skip a frame without shifting the next beat.
  while (nextStroke < 3 && roundAt + interval * nextStroke - now < 195) {
    const delay = roundAt + interval * nextStroke - now;
    if (!silent && delay >= -75) band.count(nextStroke, interval / 1000, score, delay / 1000);
    nextStroke++;
  }
  const phase = (now - roundAt) / interval;
  if (phase < 0) return;
  if (phase > 3 + tolerance() / interval) return missRound('놓쳤어!', null, now);
  const index = Math.floor(phase);
  if (index !== cue) {
    cue = index;
    flash($('#choices'), 'bounce');
    pose([1, 3, 6, 7][cue], [3, 12, 6, 15][cue]);
    // Only the three drum strikes ask the question. The answer owns beat four.
    if (cue < 3) {
      showWord(match[0][0] + '?', 'white');
      flash(letter, 'land');
    }
    lightMatchBeat(cue);
    flash($('.glass'), 'pulse');
    if (cue === 0) setTip('');
  }
  const open = Math.abs(now - roundAt - 3 * interval) <= tolerance();
  $('#choices').classList.toggle('go', open);
  target.classList.toggle('near', open);
  if (cue === 2 || cue === 3) {
    const lead = Math.max(0, 3 - phase);
    matchRing.style.opacity = String(Math.min(1, (1 - lead) * 5) * (0.98 - 0.19 * lead));
    matchRing.style.transform = `scale(${1 + lead * (reduce.matches ? 0.08 : 0.54)})`;
  }
}
function missRound(tip, b, now) {
  lock = true;
  retry = true;
  band.cutCues();
  $('#choices').classList.remove('go');
  missed(tip, b);
  resetRings();
  showWord(match[0][0], 'white');
  const wrongMeaning = b && b.dataset.meaning !== match[0] && Math.abs(now - roundAt - 3 * interval) <= tolerance();
  if (wrongMeaning) {
    showWord(byId(match[0]).words[0], 'var(--aqua)');
    setTip('이 뜻을 기억해!', pairLabel(byId(match[0])));
  } else {
    setTip('다음 박을 노려 봐!', '버튼이 금빛으로 빛날 때 톡!');
  }
  roundNext = now + 940;
  if (++misses >= 3) pause();
}
function matchHold() {
  const normal = Math.max(650, Math.min(850, interval));
  if (!globalThis.HunterVoice || silent) return normal;
  if (!catching) return Math.max(normal, speechIndex[byId(match[0]).words[0]][2] * 900);
  const ms = phrase.words.reduce((n, word) => {
    const len = speechIndex[word][2];
    return n + Math.max(Math.min(.46, len), len / 1.35) * 1000;
  }, 200);
  return Math.max(normal, ms);
}
function matchTap(b, now) {
  if (lock) return;
  const gap = now - roundAt - 3 * interval;
  if (Math.abs(gap) > tolerance()) return missRound(gap < 0 ? '아직이야!' : '늦었어!', b, now);
  if (b.dataset.meaning !== match[0]) return missRound('다른 뜻!', b, now);
  lock = true;
  retry = false;
  band.cutCues();
  $('#choices').classList.remove('go');
  const p = byId(match[0]);
  resetRings();
  $('mark').style.color = toneOf(p.id);
  showWord(p.words[0] + '!', 'var(--aqua)');
  lightMatchBeat(3);
  flash(b, 'hit');
  scored(false, p, 0);
  setTip(catching ? pairLabel(p) : '');
  if (score === goal) return finish(goal + '번 모두 성공!');
  roundNext = now + matchHold();
}

function listGrid() {
  const term = $('#search').value.replace(/\s/g, '');
  const list = $('#results');
  list.replaceChildren();
  const choices = [...entries.values()].filter(
    (e) => e.word.includes(term) || e.hint.replace(/\s/g, '').includes(term) || e.key.includes(term),
  );
  if (term) choices.sort((a, b) => Number(b.word === term) - Number(a.word === term));
  else choices.unshift(pendingGrid);
  for (const entry of [...new Set(choices)].slice(0, 60)) {
    const b = document.createElement('button');
    const bestTime = readTime(entry.parts.length === 1 ? entry.key : 'run.' + entry.key);
    const name = entry.parts.length === 1 ? entry.hint : entry.word + '  ·  ' + entry.hint;
    b.append(colorWord(name), colorWord(bestTime ? seconds(bestTime) : '', 'var(--gold)', 'small'));
    b.setAttribute('aria-pressed', entry === pendingGrid);
    b.onclick = () => {
      pendingGrid = entry;
      for (const other of list.children) other.setAttribute('aria-pressed', other === b);
    };
    list.append(b);
  }
  if (!list.children.length) put('#results', '다른 글자를 찾아봐!');
}
function settings() {
  pause();
  findPair.value=''; $('#pair').replaceChildren(new Option(pairLabel(phrase),phrase.id));listPairs();
  $('#song').value = tracks.indexOf(track);
  $('#slow').checked = slow;
  $('#speakNotes').checked = speakNotes;
  pendingGrid = grid;
  $('#search').value = '';
  if (game === 'grid') listGrid();
  $('#settings').showModal();
  $('#close').focus();
}
if (catching) {
  document.body.classList.add('catching');
  $('header a').setAttribute('aria-label','별의 뜻 다시 보기');
  $('header a').onclick = event => {
    event.preventDefault();
    parent.CatchChallenge.leave(window);
  };
  $('#options').hidden = true;
  for (const b of document.querySelectorAll('nav button')) {
    b.hidden = game !== b.dataset.game;
    b.disabled = true;
  }
  const count = Number(query.get('turns'));
  const step = count > 1 ? query.get('turn') + '/' + count + '  ' : '';
  $('h1').lastChild.textContent = step + pairLabel(phrase);
} else $('#options').onclick = $('#selection').onclick = settings;
function exitSettings() {
  $('#settings').close();
  if (game === 'beat') $('#drum').focus({ preventScroll: true });
}
$('#close').onclick = exitSettings;
$('#pause').onclick = pause;
$('#search').oninput = listGrid;
$('#reset').onclick = () => {
  exitSettings();
  reset();
};
$('#apply').onclick = () => {
  const nextPhrase = byId($('#pair').value),
    nextTrack = tracks[$('#song').value],
    nextSlow = $('#slow').checked;
  const changed =
    game === 'grid'
      ? grid !== pendingGrid
      : slow !== nextSlow || phrase !== nextPhrase || track !== nextTrack;
  if(game==='grid'){
    grid=pendingGrid;
    phrase=byId(grid.parts[0].id)||nextPhrase;
  }else{
    phrase=nextPhrase;
    if(grid.parts[0].id!==phrase.id)grid=entries.get(phrase.id);
  }
  track = nextTrack;
  slow = nextSlow;
  if (game==='beat') {
    speakNotes = $('#speakNotes').checked;
    memory.write('speakNotes',speakNotes?'on':'off');
  }
  exitSettings();
  if (changed) reset();
  updateURL();
};
function listPairs(term=''){
  const select=$('#pair'),selected=select.value||phrase.id;
  const list=[byId(selected),...phrases.filter(p=>(p.id[0]+pairLabel(p).replaceAll(' ','')).includes(term.replaceAll(' ',''))||p.id.includes(term)).slice(0,60)];
  select.replaceChildren(...[...new Set(list)].filter(Boolean).map(p=>new Option(pairLabel(p),p.id)));
  select.value=selected;
}
const findPair=document.createElement('input');
findPair.type='search';findPair.placeholder='뜻이나 음 찾기'; findPair.setAttribute('aria-label','뜻이나 음 찾기');
$('#pair').before(findPair);findPair.oninput=()=>listPairs(findPair.value);
listPairs();
const shuffleGame=document.createElement('button');
shuffleGame.textContent='무작위 한 판';shuffleGame.type='button';
shuffleGame.id='randomRoom';
shuffleGame.onclick=()=>{const pair=game==='grid'?pendingGrid.parts[0].id:$('#pair').value;location.href='rhythm.html?game=random&pair='+encodeURIComponent(pair)};
$('#settings .actions').before(shuffleGame);
tracks.forEach((t, i) =>
  $('#song').add(new Option(`${i + 1}. ${t.name} · ${t.instrument} · ${t.bpm} BPM`, i)),
);
document
  .querySelectorAll('button[data-hunter]')
  .forEach((b) => (b.onclick = () => changeHunter(b.dataset.hunter)));
$('#quiet').onclick = () => {
  silent = !silent;
  memory.write('silent', String(silent));
  if (silent) band.stop();
  else if (status === 'playing') enableSound();
  readyLabel();
};
function updateURL() {
  const url = new URL(location.href);
  url.searchParams.set('game', game);
  url.searchParams.set('pair', game === 'grid' ? grid.key : phrase.id);
  history.replaceState(null, '', url);
}
document.querySelectorAll('nav button').forEach(
  (b) =>
    (b.onclick = () => {
      if (catching || game === b.dataset.game) return;
      game = b.dataset.game;
      updateURL();
      reset();
    }),
);
function tap(b, eventTime) {
  if (!b || $('#settings').open) return;
  const wall = performance.now();
  const now = eventTime && Math.abs(wall-eventTime)<180 ? eventTime : wall;
  if (b.id === 'drum' && game === 'beat') {
    if (status === 'playing') beatTap(now);
    else if (status !== 'done' || now - finishedAt > 550) start();
  } else if (status === 'playing') {
    if (game === 'grid' && b.dataset.tile) gridTap(b, now);
    if (game === 'match' && b.dataset.meaning) matchTap(b, now);
  }
}
$('#play').onclick = start;
const controls = $('main');
for (let i = 0; i < 33; i++) {
  const bar = document.createElement('i');
  const d = Math.abs(i - 16);
  bar.style.setProperty('--n', d);
  bar.style.height = 12 + Math.abs(Math.sin(d * 1.55 + 0.66)) * 53 + Math.cos(d * 0.97) * 20 + '%';
  bar.style.background = D.palette[d % 7];
  $('#spectrum').append(bar);
}
controls.addEventListener('pointerdown', (e) => {
  if (e.button === 0 && e.isPrimary) tap(e.target.closest('button'), e.timeStamp);
});
controls.addEventListener('click', (e) => {
  if (!e.detail) tap(e.target.closest('button'), e.timeStamp);
});
document.addEventListener('keydown', (e) => {
  if ($('#settings').open || e.altKey || e.ctrlKey || e.metaKey) return;
  if (e.key === 'Escape') return pause();
  if (game !== 'beat' || !['Space', 'ArrowLeft', 'ArrowRight'].includes(e.code)) return;
  if (
    e.code === 'Space' &&
    e.target.closest('button:not(#drum),a') &&
    e.target.matches(':focus-visible') &&
    status !== 'playing'
  )
    return;
  e.preventDefault();
  if (!e.repeat) tap($('#drum'),e.timeStamp);
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    pause();
    band.stop();
  }
});
window.addEventListener('pagehide', () => {
  pause();
  band.stop();
});
for (const el of document.querySelectorAll('.bars')) {
  for (const size of [15, 32, 55, 38, 76, 49, 24]) {
    const i = document.createElement('i');
    i.style.height = size + '%';
    el.append(i);
  }
}
for (let i = 0; i < 16; i++) {
  const el = document.createElement('i');
  el.style.setProperty('--a', i * 22.5 + 'deg');
  el.style.setProperty('--c', D.palette[i % 7]);
  $('#burst').append(el);
}
reset();
