import cards from './curiosity.json';
import pictures from './pictureDays.json';
import {
  definitionFor,
  entriesByKey,
  targetsAt,
  type Day,
  type Log,
  type Mission,
} from './expedition';
import { readingsFor } from './readings';
import { readAloud } from './lesson';
import { skyWord } from './constellation';
import { btn, lesson, make } from './ui';
import './curiosity.css';

// Each card is indexed by sense, not spelling. Layout: motion, two actors, prompt, reveal.
const collection: Record<string, string[]> = cards;
const plates: Record<number, string[]> = pictures;
const revisits: Record<string, string[]> = {
  '1-3': [
    'd',
    'diving-mask',
    'fish',
    '물고기와 눈을 맞추려면 어디까지 내려갈까?',
    '물 위에서 물속으로, [수중/물] 세계에 도착!',
  ],
  '1-4': [
    'w',
    'sailboat',
    'performing-arts',
    '물 위에 무대를 만들면 뭐라고 부를까?',
    '배 위에서 노래해도 [수상/물] 무대가 돼.',
  ],
  '1-5': [
    'w',
    'tropical-fish',
    'flashlight',
    '깜깜한 물속 동굴에서 길을 보려면?',
    '물에 젖어도 되는 [수중/물] 손전등을 켜 봐!',
  ],
  '3-5': [
    'g',
    'water-wave',
    'salt',
    '바닷물을 햇볕에 말리면 뭐가 남을까?',
    '물은 날아가고 하얀 소금이 남아.',
  ],
  '5-2': [
    'p',
    'droplet',
    'water-wave',
    '물 위에 비가 한 방울 떨어지면?',
    '[수면/물] 위로 동그란 물결이 퍼져.',
  ],
  '5-5': [
    's',
    'trophy',
    'clapping-hands',
    '상을 받은 친구에게 뭐라고 인사할까?',
    '“[수상/받다]을 축하해!” 짝짝짝!',
  ],
  '6-5': [
    'j',
    'deciduous-tree',
    'evergreen-tree',
    '소나무도 가로수가 될 수 있을까?',
    '그럼! 길을 따라 줄지어 심으면 [가로수]야.',
  ],
};

export function secret(day: Day, slot: number) {
  const m = day.missions[slot];
  const repeat = revisits[day.id + '-' + slot];
  const [motion, left, right, prompt, reveal] = repeat ?? collection[m.target];
  return { motion, left, right, prompt, reveal };
}

// Find an earlier word that shares a *meaning* with today's word. Never
// equate the two 수 in 水 and 受. Exclude today's answers and homographs.
export function earlierWord(day: Day, log: Log) {
  const today = day.missions.map((m) => skyWord(m.target));
  const choices = [];
  const seen = new Set<string>();
  for (let gap = 2; gap <= 8; gap++) {
    const i = day.id - 1 - gap;
    if (i < 0 || log.steps[i] !== 6) continue;
    for (const target of new Set(targetsAt(i, log))) {
      const { word, roots } = skyWord(target);
      const row = entriesByKey.get(target);
      if (!row) continue;
      if (today.some((t) => t.word === word) || word.length !== 2 || word[0] === word[1]) continue;
      for (const m of day.missions) {
        for (const { sense } of readingsFor(m)) {
          const place = word.indexOf(sense.char);
          if (place < 0 || roots[place] !== sense.root) continue;
          // Same root can have different classroom meanings (e.g. 空).
          // Use only transparent pairs, with the everyday gloss, before the child sees the colours.
          if (row[1 + place] !== sense.gloss || target === '수정/물' || m.target === '수정/물')
            continue;
          const clue = sense.gloss;
          if (word.includes(clue) || clue.includes(sense.char) || seen.has(target)) continue;
          seen.add(target);
          choices.push({ i, target, word, sense, pair: m.target, clue });
        }
      }
    }
  }
  if (!choices.length) return;
  // Avoid repeating a single example when the first days share several roots.
  const early = ['', '', '', '수영/물', '수중/물', '수상/물'][day.id];
  return choices.find((c) => c.target === early) ?? choices[day.id % choices.length];
}

export function memoryGame(parent: HTMLElement, day: Day, log: Log, save?: () => void) {
  const cue = earlierWord(day, log);
  if (!cue) return;
  const { i, target, word, sense, pair, clue } = cue;
  const wrap = make(parent, 'div', 'echo-play');
  make(wrap, 'small', '', '✦  ' + (i + 1) + '일 차에서 온 별');
  const question = make(
    wrap,
    'strong',
    '',
    '‘' + word + '’에서 ‘' + clue + '’의 뜻이 담긴 글자는?',
  );
  make(wrap, 'span', '', definitionFor(target));
  const picks = make(wrap, 'div', 'echo-letters');
  const message = make(wrap, 'div', 'echo-result');
  message.setAttribute('role', 'status');
  for (const ch of word) {
    btn(
      picks,
      'echo-tile',
      ch,
      () => {
        const hit = ch === sense.char;
        if (save && !log.echoV1?.[day.id - 1]) {
          (log.echoV1 ??= {})[day.id - 1] = hit ? 1 : 2;
          save();
        }
        for (const button of picks.querySelectorAll('button')) button.disabled = true;
        picks.hidden = true;
        question.textContent = hit ? '같은 뜻을 찾았어!' : '여기에 숨어 있었어!';
        lesson(make(message, 'b'), '[' + target + ']  ↔  [' + pair + ']');
        lesson(make(message, 'div'), '두 낱말에 숨은 별은 ‘' + readAloud(sense) + '’!');
      },
      ch,
    );
  }
}

function actor(el: HTMLElement, name: string) {
  const img = make(el, 'img') as HTMLImageElement;
  img.alt = '';
  img.src = import.meta.env.BASE_URL + 'places/' + name + '.svg';
  img.onerror = () => {
    img.hidden = true;
  };
  return img;
}

function count(mask: number) {
  return mask.toString(2).split('1').length - 1;
}

function picture(parent: HTMLElement, day: Day, mask: number) {
  const area = make(parent, 'div', 'story-pieces');
  area.setAttribute('role', 'img');
  area.setAttribute('aria-label', '동화 그림 ' + count(mask) + '조각 완성');
  for (const name of plates[day.id]) actor(area, name);
  const grid = make(area, 'div', 'story-cover');
  for (let i = 0; i < 6; i++) {
    const missing = !(mask & (1 << i));
    make(grid, 'i', missing ? 'unseen' : '', missing ? '✦' : '');
  }
}

export function fragments(parent: HTMLElement, day: Day, log: Log, save: () => void) {
  if (!plates[day.id]) return;
  const holder = make(parent, 'div', 'little-collection');
  function draw() {
    holder.replaceChildren();
    const mask = log.piecesV1?.[day.id - 1] ?? 0;
    make(
      holder,
      'strong',
      '',
      mask === 63 ? '✦ 오늘의 그림 완성!' : '그림 조각 ' + count(mask) + ' / 6',
    );
    picture(holder, day, mask);
    if (mask !== 63) make(holder, 'small', '', '아직 빛나지 않은 낱말을 눌러 봐.');
    const terms = make(holder, 'div', 'missing-words');
    day.missions.forEach((m, i) => {
      const done = !!(mask & (1 << i));
      const tile = btn(
        terms,
        done ? 'gathered' : '',
        i + 1 + '번째 ' + m.word + (done ? ' 다시 보기' : ' 조각 찾기'),
        () => openSecret(tile, day, i, log, save, draw),
      );
      make(tile, 'span', '', done ? '✦' : String(i + 1));
      lesson(make(tile, 'b'), '[' + m.target + ']');
    });
  }
  draw();
}

const clockHands: Record<string, string> = { 시침: '90deg', 분침: '360deg', 초침: '360deg' };

function openSecret(
  anchor: HTMLElement,
  day: Day,
  slot: number,
  log: Log,
  save?: () => void,
  redraw?: () => void,
) {
  const home = anchor.closest<HTMLElement>('#malbit-home')!;
  const m = day.missions[slot];
  const card = secret(day, slot);
  const modal = make(home, 'dialog', 'little-story') as HTMLDialogElement;
  modal.setAttribute('aria-label', m.word + ' 이야기');
  const box = make(modal, 'div', 'secret-body');
  modal.onkeydown = (e) => e.stopPropagation();
  modal.onclose = () => {
    modal.remove();
    if (redraw && anchor.isConnected) {
      const row = anchor.parentElement!.parentElement!;
      redraw();
      row.querySelectorAll('button')[slot]?.focus({ preventScroll: true });
    }
  };
  modal.onclick = (e) => {
    if (e.target === modal) modal.close();
  };
  btn(box, 'sky-close', '이야기 닫기', () => modal.close(), '×');
  lesson(make(box, 'b', 'secret-name'), '[' + m.target + ']');
  const breakdown = make(box, 'div', 'secret-parts');
  for (const { sense } of readingsFor(m)) {
    if (breakdown.childElementCount) make(breakdown, 'small', '', '+');
    lesson(make(breakdown, 'span'), readAloud(sense));
  }
  make(box, 'p', 'secret-ask', card.prompt);
  const stage = btn(box, 'mini-stage', '그림 다시 움직이기', () => {
    for (const a of stage.getAnimations({ subtree: true })) {
      a.cancel();
      a.play();
    }
  });
  stage.dataset.move = card.motion;
  stage.dataset.subject = m.word;
  stage.dataset.target = m.target;
  const hour = clockHands[m.word];
  if (hour) {
    stage.classList.add('clock');
    stage.style.setProperty('--hour', hour);
  }
  actor(stage, card.left);
  actor(stage, card.right);
  make(stage, 'i');
  const trail = make(stage, 'div', 'scene-trail');
  trail.setAttribute('aria-hidden', 'true');
  for (let i = 0; i < 6; i++) {
    const particle = make(trail, 'em');
    particle.style.setProperty('--order', String(i));
  }
  make(stage, 'span', '', '↻');
  lesson(make(box, 'p', 'secret-answer'), card.reveal);
  if (save && plates[day.id]) {
    const masks = (log.piecesV1 ??= {});
    const mask = masks[day.id - 1] ?? 0;
    const added = mask | (1 << slot);
    if (mask !== added) {
      masks[day.id - 1] = added;
      save();
    }
    const little = make(box, 'div', 'secret-bonus');
    picture(little, day, added);
    make(
      little,
      'strong',
      '',
      added === 63
        ? '그림 완성!'
        : (added === mask ? '찾은 조각' : '그림 조각 발견!') + '  ' + count(added) + ' / 6',
    );
    if (added === 63) lesson(make(box, 'p', 'secret-line'), day.line);
  }
  btn(box, 'secret-back', '돌아가기', () => modal.close(), '돌아가기');
  modal.showModal();
}

export function invite(parent: HTMLElement, day: Day, m: Mission, log: Log, save?: () => void) {
  const slot = day.missions.indexOf(m);
  const { prompt } = secret(day, slot);
  const tap = btn(parent, 'star-secret', prompt + ' 그림 열기', () =>
    openSecret(tap, day, slot, log, save),
  );
  make(tap, 'i');
  make(tap, 'span', '', prompt);
  make(tap, 'b', '', '톡 ›');
}
