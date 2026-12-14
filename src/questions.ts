import { words, type Word } from './words';
import { parts } from './lexicon';
import { wordRef, readAloud, senseRef } from './lesson';
import { viewFor } from './places';
import type { Page } from './year';
import type { Card } from './expedition';
import glossary from './glossary.json';

const guide: Record<string, string[]> = glossary;
const key = (r: Word) => r[0] + '/' + r[1];
export const meaning = (r: Word) => guide[key(r)][1];
const definition = (r: Word) => wordRef(r) + ' · ' + meaning(r);
const example = (r: Word) => r[3].replace(/^.. · /, '').replaceAll(r[0], wordRef(r));
const meaningPair = (r: Word) => parts(r).map(readAloud).join(' + ');

// The story illustration belongs to the first question. Other questions
// use the chosen word's own landscape, including when it is revisited.
function vignette(id: number): string | undefined {
  if ((id >= 32 && id <= 44) || id === 49 || id === 50 || id === 52 || id === 53) return 'letter186';
  if (id >= 55 && id <= 59) return 'letter187';
  if ([89, 91, 92, 97, 99, 114, 115, 116, 120].includes(id)) return 'letter181';
  if (id >= 93 && id <= 106) return 'letter180';
  if ([182, 184, 185, 201, 208, 209, 210].includes(id)) return 'letter188';
  if ([211, 213, 216, 220, 221, 232, 233, 234, 235, 236, 238, 241, 244, 250].includes(id))
    return 'letter189';
  if (id === 319 || id === 320 || id === 323) return 'letter183';
  if ([321, 322, 324, 325].includes(id)) return 'letter182';
  if ([31, 218, 326, 358].includes(id)) return 'letter185';
  if ([90, 151, 181, 212, 243, 273, 304, 330, 331, 332, 333, 334].includes(id) || id >= 361)
    return 'letter184';
}
// Replaying a saved question always presents the same options, even offline.
// Distractors never have the answer's spelling. For twins we compare meanings.
export function questions(page: Page, rows: Word[]): Card[] {
  let state = Math.imul(page.id, 2654435761) >>> 0;
  const rand = (n: number) => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return Math.floor((state * n) / 4294967296);
  };
  const sample = (list: Word[]) => list[rand(list.length)];
  return rows.map((row, step) => {
    const [word] = row,
      ref = wordRef(row),
      stars = parts(row);
    const target = key(row),
      view = (step === 0 ? vignette(page.id) : undefined) ?? viewFor(word, row[1]) ?? target;
    const correct = meaning(row);
    const avoid = new Set([word]);
    const others: Word[] = [];
    const take = (r: Word) => {
      if (avoid.has(r[0]) || meaning(r) === correct || others.some((o) => meaning(o) === meaning(r)))
        return;
      avoid.add(r[0]);
      others.push(r);
    };
    // A similar sounding neighbour plus a different setting.
    const near = words.filter((w) => w[0] !== word && [...word].some((ch) => w[0].includes(ch)));
    if (near.length) take(sample(near));
    take(sample(rows));
    for (let j = rand(words.length); others.length < 2; j = (j + 1) % words.length) take(words[j]);
    const [a, b] = others;
    const twin = words.find((w) => w !== row && w[0] === word);
    const answer = rand(3);
    const quiz = (
      prompt: string,
      scene: string,
      ask: string,
      yes: string,
      no: string[],
      clue: string,
      discovery: string,
    ): Card => {
      const choices = no.slice(0, 2);
      if (rand(2)) choices.reverse();
      choices.splice(answer, 0, yes);
      return { target, view, prompt, scene, ask, choices, answer, clue, discovery };
    };
    const defs = [meaning(twin ?? a), meaning(b)];
    const clue = meaningPair(row);
    const hint = definition(row);
    const scene = example(row);
    const gloss = stars.map((s) => s.displayGloss);
    const which = rand(2);
    const syllable = stars[which];
    const nth = which === 0 ? '첫' : '둘째';
    if (step === 0) {
      const inText = page.line.includes(ref) || page.line.includes('[' + word);
      // The story's turning points use the child's own memory as a clue.
      const moments: Record<number, [string, string, string, string, string, string]> = {
        31: [
          '물결 위에 우리 배가 떠 있던 곳은?',
          '파란 [호수/호수]',
          '눈 덮인 길',
          '높은 산꼭대기',
          '첫 번째 칸에 손가락을 담갔지.',
          '우리의 첫 [호수/호수]야. 여기서 콩별이가 노래를 불렀어.',
        ],
        58: [
          '물이 꽃을 비추는 모습은 어떤 일을 닮았을까?',
          '거울에 얼굴이 비쳐',
          '배가 물에 떠',
          '비가 내리기 시작해',
          '빛이 되돌아오는 모습을 찾아봐.',
          '빛이 [수면/물]에서 되돌아오는 [반사/돌이키다] 덕분에 눈사람이 꽃을 볼 수 있었어.',
        ],
        98: [
          '토끼는 어떤 말을 듣고 싶었을까?',
          '당근을 밟아서 미안해',
          '빨갛게 익었네',
          '한입 먹어 봐',
          '토끼가 키운 당근 잎이 납작해졌어.',
          '미안한 마음을 전하는 [사과/사과하다]야. 과수원에서 딴 [사과/모래]와는 빛깔도 다르지?',
        ],
        183: [
          '서울을 가리키는 이 말의 뜻은?',
          '나라의 중심 도시',
          '물이 오는 시설',
          '배가 드나드는 곳',
          '다른 나라에도 이런 도시가 있어.',
          '우리나라의 [수도/머리]는 서울이야. 물방울이 찾는 곳은 따로 있대.',
        ],
        184: [
          '이번에 물방울이 찾는 건?',
          '집에 물을 보내는 시설',
          '나라의 중심 도시',
          '잠을 자는 방',
          '컵에 물을 받으려면 뭘 돌리지?',
          '우리 집 부엌에는 물이 나오는 [수도/물]가 있어. 서울은 우리나라의 [수도/머리]지.',
        ],
        320: [
          '그날, 박수 치던 물고기들은 어디 있었지?',
          '무대 아래 물속',
          '무대 위',
          '구름 사이',
          '카메라를 물속에 넣었을 때 누가 보였지?',
          '[수중/물] 카메라에 담긴 물고기들이 아직도 박수를 치고 있어.',
        ],
        321: [
          '그날 우리는 어디에 올라탔지?',
          '작은 돛단배',
          '하늘을 나는 기차',
          '빨간 갈기 목마',
          '[호수/호수]를 가로질러 무대에 갔지.',
          '[승선/타다]은 배에 오르는 거야. 손바닥 위에 다시 [호수/호수]가 펼쳐져.',
        ],
        358: [
          '[수상/물]의 끝소리를 따라 어디로 날아갈까?',
          '[상공/위]',
          '[공중/하늘]',
          '[수중/물]',
          '위 [상/위]에서 시작하는 낱말이야.',
          '[수상/물] → [상공/위] → [공중/하늘] → [수중/물]. 다시 물 [수/물]를 만났어!',
        ],
        365: [
          '이 편지의 마지막 [독자/읽다]는 누굴까?',
          '지금 책을 읽는 나',
          '편지를 넣는 우체통',
          '아직 비어 있는 칸',
          '[독자/읽다]는 책을 읽는 사람이야.',
          '이 책의 [독자/읽다]인 네가 다음 이야기의 [작가/짓다]가 될 수 있어.',
        ],
      };
      if (moments[page.id]) {
        const [ask, yes, no, other, clue, found] = moments[page.id];
        return quiz(word, page.line, ask, yes, [no, other], clue, found);
      }
      return quiz(
        word,
        page.line,
        inText ? '이야기 속 ' + ref + '의 뜻은 뭘까?' : '여기서 떠올린 말, ' + ref + '의 뜻은?',
        correct,
        defs,
        inText ? clue : scene,
        inText ? hint : hint + '\n' + scene,
      );
    }
    if (step === 1 && twin) {
      return quiz(
        word,
        scene,
        '여기서는 어떤 뜻으로 썼을까?',
        correct,
        defs,
        clue,
        hint + '\n같은 소리인 ' + definition(twin) + '도 있어.',
      );
    }
    const mode = step;
    if (mode === 1 || (mode === 5 && page.id % 3 === 0)) {
      const gap = word.slice(0, which) + '?' + word.slice(which + 1);
      const wrong = [a, b, ...rows, ...words]
        .map((w) => parts(w)[which])
        .filter((s) => s.char !== syllable.char);
      const next = wrong.find((s) => s.char !== wrong[0].char)!;
      return quiz(
        gap,
        correct,
        '빈자리에 들어갈 소리를 찾아 줘.',
        senseRef(syllable),
        [senseRef(wrong[0]), senseRef(next)],
        '이런 뜻이 숨어 있어. ' + syllable.displayGloss,
        clue + ' → ' + ref + '\n' + scene,
      );
    }
    if (mode === 2 || (mode === 5 && page.id % 3 === 1)) {
      const sentence = scene.replaceAll(ref, '□□');
      const missing = scene !== sentence && !sentence.includes('[') && sentence.length < 54;
      return quiz(
        '??',
        missing ? sentence : correct,
        missing ? '빈칸에 이 장면을 담아 볼까?' : '어떤 낱말이 이 뜻을 담고 있을까?',
        ref,
        [wordRef(a), wordRef(b)],
        missing ? correct : clue,
        hint + '\n' + scene,
      );
    }
    if (mode === 3) {
      const candidates = stars.filter((s) => s.links.length > 1);
      if (candidates.length) {
        const shared = candidates[rand(candidates.length)];
        const anchor = sample(shared.links.filter((w) => w !== row));
        const other = [a, b, ...rows, ...words].filter(
          (w) => !w[0].includes(shared.char) && w[0] !== word,
        );
        const second = other.find((w) => w[0] !== other[0][0])!;
        return quiz(
          '??',
          definition(anchor),
          '‘' +
            readAloud(shared) +
            '’' +
            ((shared.char.charCodeAt(0) - 44032) % 28 ? '이' : '가') +
            ' 또 들어간 말은?',
          ref,
          [wordRef(other[0]), wordRef(second)],
          correct,
          wordRef(anchor) + ' ↔ ' + ref + '\n' + readAloud(shared) + '로 이어졌어. ' + hint,
        );
      }
    }
    if (mode === 4 || mode === 3) {
      const options = [
        ...new Set([a, b, ...rows, ...words].flatMap((w) => parts(w).map((s) => s.displayGloss))),
      ].filter((g) => !gloss.includes(g) && g !== syllable.displayGloss);
      return quiz(
        word,
        correct,
        nth + ' 글자 ‘' + senseRef(syllable) + '’에 담긴 뜻은?',
        syllable.displayGloss,
        options,
        scene,
        clue + ' → ' + ref + '\n' + correct,
      );
    }
    return quiz(
      '??',
      clue,
      '두 소리를 합치면 무슨 말이 될까?',
      ref,
      [wordRef(a), wordRef(b)],
      correct,
      hint + '\n' + scene,
    );
  });
}
