import { familyInsights } from './familyInsights';
import { dateLabel, percent } from './retention';
import { earnedFrom, type Log } from './expedition';
import { skyWord } from './constellation';
import { make } from './ui';
import './familyInsights.css';

export function familySummary(parent: HTMLElement, log: Log) {
  const {previous, recent, status, insight, talk} = familyInsights(log);
  const body = make(parent, 'section', 'family-summary');
  const date = (n:number) => dateLabel(n).slice(5).replace('-', '/');
  make(body, 'strong', 'family-lead', insight);
  const chart = make(body, 'div', 'family-weeks');
  for (const w of [previous, recent]) {
    const block = make(chart, 'div');
    make(block, 'strong', '', w === recent ? '최근 7일' : '이전 7일');
    make(block, 'small', '', date(w.from) + ' – ' + date(w.from+6));
    make(block, 'b', '', '학습 ' + w.active + '일');
    const marks = make(block, 'div', 'day-marks');
    marks.setAttribute('aria-hidden','true');
    for (const mark of w.marks) make(marks, 'i', mark ? 'studied' : '');
    make(block, 'small', '', '단서 없이 첫 정답');
    make(block, 'b', '', w.attempts ? percent(w.solo,w.attempts) : '기록 대기');
    make(block, 'small', '', w.attempts ? w.attempts + '문제 중 ' + w.solo + '개' : '제출한 답 없음');
    if (w.attempts) make(block, 'small', '', '단서 사용 ' + w.helped + '개');
  }
  make(body,'p','family-today','오늘 · ' + status);
  const prompt = make(body, 'article', 'family-talk');
  const key = [...earnedFrom(log).learned].at(-1);
  const learned = key ? skyWord(key) : undefined;
  const probe = talk && (talk.when >= recent.from || !learned) ? talk : undefined;
  const label = probe ? date(probe.when) + '에 푼 낱말' : learned ? '기본편에서 배운 말' : '';
  make(prompt, 'small', '', '함께 이야기해요' + (label ? '  ·  ' + label : ''));
  const question = learned ? '“‘' + learned.word + '’이라고 하면 어떤 장면이 떠올라? 우리 같이 그려 볼까?”'
    : '“오늘 만난 낱말 중에 그림으로 그려 보고 싶은 말이 있어?”';
  make(prompt, 'strong', '', probe?.question ?? question);
  if (probe || learned) {
    const tip = make(prompt, 'details');
    make(tip, 'summary', '', '부모님을 위한 뜻풀이');
    make(tip, 'p', '', probe?.helper ?? learned!.word + ' · ' + learned!.meaning);
  }
  const rules = make(body,'details','family-basis');
  make(rules,'summary','','어떻게 세나요?');
  make(rules,'p','','한국 시간으로 어제까지, 기본편에서 한 번이라도 답을 확인한 날에 표시해요. 같은 날 여러 번 풀어도 하루예요. 동기화된 기록만 보여요.');
  make(rules,'p','','뜻 탐정에서 처음 제출한 답 중 단서 없이 맞힌 비율이에요. 단서를 본 답도 전체에 포함해요. 아는 말, 건너뜀, 미응답은 빼요. 문제 수와 난이도가 달라질 수 있어요.');
  make(rules,'p','','기록 기능이 생기기 전의 활동은 빠질 수 있어요. 이전 기기에서 로그아웃 상태로 공부했다면 먼저 그 기기에서 아이의 기록을 연결해 주세요.');
}
