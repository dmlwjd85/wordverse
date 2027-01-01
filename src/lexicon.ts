import suggestions from './ranks.json';
import { malbitKey, treeRoots } from './malbitKeys';
import { compounds } from './compounds';
import { words, type Word } from './words';
import glossary from './glossary.json';
import { publishedHun, approved, palette } from './malbitFeed';
export const colors = palette;
const guide: Record<string, string[]> = glossary;
const rootsOf = (row: Word) => guide[row[0] + '/' + row[1]][0];

const grades: Record<string, number> = suggestions.grades;
export function rankFor(ch: string, root: string) {
  const grade = approved(ch, root)?.grade ?? grades[malbitKey(ch, root)];
  return grade ? grade - 1 : -1;
}
// Keep resolved roots beside the existing zero-based colour array. These
// ephemeral keys never change stored progress or the format of lesson marks.
const senseKeys = new WeakMap<number[], string[]>();
export const wordKey = (tones: number[], at: number) => senseKeys.get(tones)?.[at];
export function rowRanks(row: Word) {
  const senses = parts(row);
  const tones = senses.map(s => s.rank);
  senseKeys.set(tones, senses.map(s => s.char + s.root));
  return tones;
}
export function wordRanks(word: string, hanja: string) {
  const roots = Array.from(hanja.replaceAll(' ', ''));
  let i = 0;
  const keys = Array.from(word, (ch) => ch === ' ' ? '' : ch + (roots[i++] ?? ''));
  const tones = keys.map(k => k ? rankFor(k[0], k.slice(1)) : -1);
  senseKeys.set(tones, keys);
  return tones;
}
const waterOrder = ['물', '셈', '손', '목숨', '지키다', '뛰어나다', '받다', '머리', '짐승', '나무'];
export type Sense = {
  char: string;
  gloss: string;
  root: string;
  readonly displayGloss: string;
  id: string;
  rank: number;
  links: Word[];
};
export const byLetter = new Map<string, Sense[]>();
// One root can have several child-friendly senses, e.g. 空 in 상공 and 공간.
// Its grade is shared, while the word's contextual clue must remain distinct.
const contextual = new Set<string>();
// Some standard headings give a different sense of the same character. Keep the
// approved colour and use the meaning of this word in the child's question.
const alternateHun: Record<string, string> = {
  구球: '옥경쇠',
  경景: '별',
  대臺: '능',
  비祕: '귀신',
  의椅: '가래나무',
  침沈: '장마물',
  연然: '불사를',
  용熔: '거푸집',
  항港: '물 갈라질',
  상象: '모양·코끼리',
  준準: '수준기',
  축軸: '바디집',
  폭暴: '햇빛 쪼일',
  자者: '놈',
  주宙: '집',
  의擬: '의논할',
  혜彗: '비',
  과過: '지날',
  면面: '낯',
  원院: '원집',
  현絃: '줄풍류',
  공公: '공변될',
  문文: '무늬',
  장章: '문채',
  밀密: '빽빽할',
  전電: '번개',
  호號: '울부짖을',
  주奏: '아뢸',
};
function lessonGloss(char: string, root: string, gloss: string) {
  const key = malbitKey(char, root);
  const hun = publishedHun(char, root);
  // These lessons use a narrower meaning than the headword in the full dictionary.
  if (key === '고故' && hun === '까닭' && gloss === '옛날') return '옛';
  if (key === '공公' && hun === '공변될(공평할)' && gloss === '함께') return '함께';
  if (key === '비祕' && hun === '숨길(다른 글자꼴)' && gloss === '비밀') return '비밀';
  if (key === '용熔' && hun === '녹일' && gloss === '녹다') return '녹을';
  if (key === '반反' && hun === '반대할' && gloss === '돌이키다') return '돌이킬';
  if (key === '주宙' && hun === '우주' && gloss === '시간') return '시간';
  if (key === '채採' && hun === '캐거나 딸' && gloss === '들이다') return '캘';
  if (!hun || contextual.has(key) || alternateHun[key] === approved(char, root)?.hun) return gloss;
  return hun;
}
for (const row of words) {
  for (const k of [0, 1]) {
    const char = row[0][k],
      gloss = row[k + 1],
      key = char + gloss,
      root = rootsOf(row)[k];
    const list = byLetter.get(char) ?? [];
    // Keep existing journal keys. A shared gloss can hide two different roots.
    const original = list.find((s) => s.id === key);
    const id = original && original.root !== root ? key + '/' + root : key;
    let item = list.find((s) => s.id === id);
    if (!item) {
      if (list.some((other) => other.root === root && other.gloss !== gloss))
        contextual.add(malbitKey(char, root));
      item = {
        char,
        gloss,
        id,
        root,
        links: [],
        get rank() {
          return rankFor(char, root);
        },
        get displayGloss() {
          return lessonGloss(char, root, gloss);
        },
      };
      list.push(item);
      byLetter.set(char, list);
    }
    item.links.push(row);
  }
}
for (const list of byLetter.values()) list.sort((a, b) => a.rank - b.rank);
export const senses = [...byLetter.values()].flat();
// The lake and the first saved star are always 水, even when 數 ranks first.
export const first = byLetter.get('수')!.find((s) => s.id === '수물')!;
export function meaningsFor(ch: string) {
  return [...(byLetter.get(ch) ?? [])].sort((a, b) => a.rank - b.rank);
}
export function parts(row: Word) {
  return [0, 1].map((i) =>
    byLetter.get(row[0][i])!.find((s) => s.gloss === row[i + 1] && s.root === rootsOf(row)[i])!,
  );
}
export const findSense = (id: string) => senses.find((s) => s.id === id) ?? first;
export const waterSenses = waterOrder.map((meaning) => findSense('수' + meaning));
export function neighbors(s: Sense, learned?: ReadonlySet<Word>) {
  const same = s.links.slice().sort((a, b) => Number(b[0][0] === s.char) - Number(a[0][0] === s.char));
  if (s.id === '중속') same.sort((a, b) => Number(b[0] === '수중') - Number(a[0] === '수중'));
  const seen = new Set<string>();
  const result: { word: Word; to: Sense }[] = [];
  for (const word of same) {
    if (learned && !learned.has(word)) continue;
    const to = parts(word).find((t) => t !== s);
    if (!to || seen.has(to.id)) continue;
    result.push({ word, to });
    seen.add(to.id);
  }
  return result;
}
export const trees = Object.keys(treeRoots);
const longer = Object.keys(compounds).sort((a, b) => b.length - a.length);
const baseWords = new Map(words.map((w) => [w[0] + '/' + w[1], w]));
export type Hit = {
  at: number;
  word: string;
  tones: number[];
  row?: Word;
  ambiguous?: Word[];
  provisional?: boolean;
  tree?: boolean;
};
const groups = new Map<string, Word[]>();
for (const row of words) groups.set(row[0], [...(groups.get(row[0]) ?? []), row]);
function interpret(word: string, text: string, at: number) {
  const rows = groups.get(word)!;
  if (rows.length === 1) return rows[0];
  const left = text
    .slice(0, at)
    .split(/[.!?。\n]/)
    .pop()!
    .slice(-17);
  const right = text
    .slice(at + word.length)
    .split(/[.!?。\n]/)[0]
    .slice(0, 18);
  if (word === '사과') {
    // Check counters before the verb stem 하, as in 사과 하나.
    if (
      /^(?:를|가|는|도)?\s+(?:하나(?!요)|한 개|한 알|한 입|한 조각)/.test(right) ||
      /(?:빨간|맛있는|주워 온|손에 든)\s*$/.test(left)
    )
      return rows[0];
    if (
      /미안|잘못|용서|진심/.test(left + right) ||
      /^(를? *(좀 *)?(해|했|하|받|듣|드|건네)|할게)/.test(right)
    )
      return rows[1];
    if (/빨간|과일|껍질|나무|과수원|달콤|아삭|한입|깎|먹|베어|조각|굴러|닦아/.test(left + right))
      return rows[0];
  }
  if (word === '수도') {
    if (/나라|서울|한국|도시|프랑스|일본/.test(left + right)) return rows[0];
    if (/물|부엌|싱크대|잠그|틀어/.test(left + right)) return rows[1];
  }
  if (word === '수상') {
    if (/^(?:은|이|을)? *(?:· *)?상을 *받/.test(right)) return rows[1];
    if (/^(?:은|이)? *(?:· *)?물 *위/.test(right)) return rows[0];
    if (/^ *(스키|보트|택시|무대|안전|버스|스포츠|레저|비행기|자전거|에서)/.test(right))
      return rows[0];
    if (/^(했|하였|자|작|을|의 기쁨| 소감| 경력|한 작품|한 선수)/.test(right)) return rows[1];
    if (/상장|대회|메달|우승|작품|시상|선정|공모전/.test(left)) return rows[1];
    if (/물 위|바다|호수|강물|보트|강 위/.test(left)) return rows[0];
  }
  if (word === '기상') {
    if (/^(?:하|했|할|합니|해|한| 시간)/.test(right)) return rows[1];
    if (/날씨|예보|정보|바람|무지개|관측|비가|구름|기온/.test(left + right)) return rows[0];
    if (/잠|일어나|이불|알람|아침|기지개|기상(하|했| 시간)/.test(left + word + right))
      return rows[1];
  }
  if (word === '수면') {
    if (/^ *(위|아래|에 떠|에 비|이 잔잔|이 출렁|으로 올라|· 물의)/.test(right)) return rows[0];
    if (
      /수면( 시간|시간|제|의 질| 장애| 부족)|꿈|밤|잠|베개|피곤|부족|충분|깊은|하품|취하/.test(
        left + word + right,
      )
    )
      return rows[1];
    if (/연못|물고기|비치|물결|바다|호수|물 위|강물|잔잔|오리|나뭇잎|반짝/.test(left + right))
      return rows[0];
  }
}
// In free input, identical syllables may straddle a particle or an ending.
// Keep the expression uncoloured if the dictionary sense is unsupported.
function outsideWord(text: string, i: number, word: string) {
  const before = text[i - 1] ?? '';
  const joined = /[가-힣]/.test(before);
  const after = text.slice(i + 2);
  switch (word) {
    case '귀가': {
      // 歸家 is also a valid standalone search. In a sentence look for a
      // homecoming cue, never a suffix of 까마귀, 당나귀, 잎사귀, etc.
      const left = text.slice(0, i).trimEnd();
      if (joined && !/(안전|조기|야간)$/.test(left)) return true;
      if (/^(?:하|해|했|합니|한|할|함|후|를|가|는|의|에|도|자|만|중)/.test(after)) return false;
      if (
        /^\s*(?:시간|시각|예정|완료|조치|중이|중에|후에|전에|했|해요|하다|하자|하는 길)/.test(after)
      )
        return false;
      if (/^\s+(?:중|후|전)(?=\s|[.!?]|$)/.test(after)) return false;
      if (/^(?:\s*·\s*집|\s*↔)/.test(after) || left.endsWith('→')) return false;
      if (/\S/.test(after) && !/^\s*[.!?。]/.test(after)) return true;
      return (
        left !== '' &&
        !/(집으로|집에|무사히|안전하게|일찍|늦게|바로|조기|안전|야간|학교에서)$/.test(left)
      );
    }
    case '화가':
      return joined || /^\s*(?:난|났|날|나|치밀|많|풀|솟|가라앉|쌓|목까|머리)/.test(after);
    case '서가':
      return joined && !text.slice(0, i).endsWith('도서관');
    case '사서':
      return (
        i > 0 &&
        !/^(?: ?선생|가|는|를|의|에게|와|님|실|직| ·| ↔)/.test(after) &&
        !text.slice(0, i).trimEnd().endsWith('↔') &&
        !/도서관\s*$/.test(text.slice(0, i))
      );
    case '지면':
      return joined;
    case '지도':
      return (
        joined &&
        !/(세계|보물|우주|한국|전국|나라|관광|도로|마을|학교|안내|지하철)$/.test(text.slice(0, i))
      );
    case '고도':
      return joined && !/(최|초|비행|해발)$/.test(text.slice(0, i));
    case '동해':
      return joined && /^(?:$|요|서|도|라|야|\s|[.!?])/.test(after);
    case '파도':
      return /[아고]/.test(before);
    case '도시':
      return after.startsWith('락');
    case '비상':
      return /^(?:구|벨|용|약|등|시|사태| 연락| 대피| 상황)/.test(after);
    case '일기':
      return /^\s*예보/.test(after);
    case '모자':
      return /^(?:라(?:다|서|요|지|고도|\s|$)|란|랐|랄|람)/.test(after);
    case '자전':
      return after.startsWith('거');
    case '상하':
      return before === '이';
    case '심해':
      return before === '조';
    case '지진':
      return before === '어' && after.trimStart().startsWith('않');
    case '승선':
      return before === '결';
    case '수로':
      return before === '온';
    case '수상':
      return /^(해|한 사람|한 소리|쩍|하다|한데|하게|하네|하다고|히)/.test(after);
    case '목마':
      return /^(르|른|름|라)/.test(after);
    case '우수':
      return after.startsWith('수');
    case '수도':
      return /^(꼭지|관|료)/.test(after) || /[할볼될갈] $/.test(text.slice(0, i));
  }
  return false;
}

export function analyze(text: string): Hit[] {
  const hits: Hit[] = [];
  for (let i = 0; i < text.length;) {
    const tree = trees.find((t) => text.startsWith(t, i));
    if (tree) {
      hits.push({
        at: i,
        word: tree,
        tones: wordRanks(tree, treeRoots[tree]),
        tree: true,
      });
      i += tree.length;
      continue;
    }
    const compound = longer.find((w) => text.startsWith(w, i));
    if (compound) {
      const [roots, , base] = compounds[compound];
      hits.push({ at: i, word: compound, tones: wordRanks(compound, roots), row: baseWords.get(base) });
      i += compound.length;
      continue;
    }
    const word = text.slice(i, i + 2);
    if (!groups.has(word) || outsideWord(text, i, word)) {
      i++;
      continue;
    }
    const row = interpret(word, text, i);
    hits.push(
      row
        ? { at: i, word, tones: rowRanks(row), row }
        : { at: i, word, tones: [], ambiguous: groups.get(word) },
    );
    i += 2;
  }
  return hits;
}
