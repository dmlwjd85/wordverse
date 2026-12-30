import { contextTarget, days, earnedFrom, type Log } from './expedition';
import { skyWord } from './constellation';
import { malbitKey } from './malbitKeys';
import { solved, missed, hintUsed } from './insights';
import { contextScene } from './context';
import { colorWord, make, lesson } from './ui';
import { wordRanks } from './lexicon';
import { describe, localTime, sessions } from './journey';
import { transferStats } from './transfer';
import { transferReport } from './transferReport';
import { familySummary } from './familyInsightsView';

export function reportFor(log: Log) {
  const { learned } = earnedFrom(log);
  const encountered = new Set(
    [...learned].flatMap((key) => [...skyWord(key).roots].map((r) => malbitKey('', r))),
  );
  const records = Object.entries(log.contextV1 ?? {})
    .flatMap(([key, mark]) => {
      const day = Number(key);
      if (!(mark & solved) || log.steps[day] <= (day < 30 ? 3 : 2)) return [];
      const item = skyWord(contextTarget(day));
      return [
        {
          day,
          item,
          independent: mark === solved,
          helped: !!(mark & hintUsed),
          retried: !!(mark & missed),
        },
      ];
    })
    .reverse();
  return {
    completed: days.filter((day, i) => log.steps[i] === day.count).length,
    learned: learned.size,
    encountered: encountered.size,
    opened: log.openedV1?.length ?? 0,
    independent: records.filter((r) => r.independent).length,
    records,
  };
}
export function report(parent: HTMLElement, log: Log) {
  const data = reportFor(log);
  familySummary(parent, log);
  make(parent, 'p', 'family-foot', '기본편 탐험 ' + data.completed + ' / ' + days.length + '일');
  if (log.probesV1?.length) {
    const box=make(parent,'details','journey-history');
    make(box,'summary','','일주일 뒤 추리');
    const stats=transferStats();
    stats.add(log);
    transferReport(box,stats,true);
  }
  const groups = sessions(log);
  if (groups.length) {
    const history=make(parent,'details','journey-history');
    make(history,'summary','','최근 학습 흐름');
    make(history,'p','family-foot','기본편 최근 5번 · 한국 시간 · 30분 이상 쉬면 새로 세요. 마지막 기록은 실제 종료 시각과 다를 수 있어요.');
    for (const [i,s] of [...groups.entries()].slice(-5).reverse()) {
      const row=make(history,'article');
      make(row,'time','',localTime(s.start.at)+(i?' · 다시 시작':' · 첫 기록'));
      make(row,'strong','',describe(s.start));
      if (s.answer) make(row,'div','','첫 답 확인 '+localTime(s.answer.at)+' · '+describe(s.answer));
      else make(row,'div','','답 확인 전');
      make(row,'div','','마지막 '+localTime(s.last.at)+' · '+describe(s.last));
    }
  }
  const grid = make(parent, 'div', 'insight-cards');
  for (const [label, n] of [
    ['맞힌 낱말', data.learned],
    ['낱말 속 한자', data.encountered],
    ['직접 열어 본 한자', data.opened],
  ]) {
    const row = make(grid, 'div');
    make(row, 'b', '', String(n));
    make(row, 'small', '', String(label));
  }
  make(
    parent,
    'p',
    'family-foot',
    '뜻이 다르면 다른 낱말로 세고, 같은 한자는 한 번만 세요. 사전에서 열어 본 한자도 포함해요.',
  );
  make(parent, 'h3', '', '문장에서 뜻 짐작하기');
  make(
    parent,
    'p',
    'insight-summary',
    data.records.length
      ? '문장 문제 ' +
          data.records.length +
          '개 중 ' +
          data.independent +
          '개를 단서 없이 첫 시도에 맞혔어요.'
      : '새 문장의 빈칸을 채우면 여기에 기록이 쌓여요.',
  );
  make(parent, 'small', 'family-foot', '이번 업데이트 이후 처음 푼 문장 문제부터 기록해요. ');
  const echoes = Object.values(log.echoV1 ?? {});
  if (echoes.length) {
    make(parent, 'h3', '', '다시 만난 글자');
    make(parent, 'p', 'insight-summary',
      '이전 수업의 낱말에서 뜻에 맞는 글자를 ' + echoes.length + '번 중 ' +
      echoes.filter(x => x === 1).length + '번 첫 시도에 찾았어요.');
    make(parent, 'small', 'family-foot',
      '그림과 색이 없는 선택 활동이에요. 수업마다 처음 고른 답만 세요. 장기 기억을 측정한 결과는 아니에요.');
  }
  if (!data.records.length) return;
  make(parent, 'h3', '', '문장별 기록');
  make(parent, 'small', 'family-foot', '낱말을 누르면 아이가 푼 문장이 보여요.');
  const history = make(parent, 'div', 'insight-list');
  for (const { day, item, independent, helped, retried } of data.records) {
    const record = make(history, 'details');
    const row = make(record, 'summary');
    make(row, 'small', '', day + 1 + '일 차');
    const text = make(row, 'span');
    colorWord(make(text, 'b'), item.word, wordRanks(item.word, item.roots));
    make(text, 'small', '', item.meaning);
    const target = contextTarget(day);
    const scene = contextScene(target, day + 1);
    lesson(make(record, 'p'), scene.replace(/□+/, '[' + target + ']'));
    make(
      row,
      'strong',
      '',
      independent
        ? '스스로'
        : helped && retried
          ? '단서와 재도전'
          : helped
            ? '단서 활용'
            : '재도전',
    );
  }
}
