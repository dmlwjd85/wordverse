import { answerDates, type Journey } from './journey';
import { counts, offers, tally, type Transfers } from './transfer';
import { koreaDay } from './studyVisits';

export const reviewStart = koreaDay(Date.UTC(2026,11,31));
export const reviewEnd = reviewStart + 28;
const exact = () => ({ eligible:0, returned:0, waiting:0 });
function period(from:number, length:number, cutoff:number) {
  return {
    from, until:Math.min(cutoff,from+length), length, active:0, readers:0, respondents:0,
    eligible:0, returned:0, ...counts(), d1:exact(), d7:exact(),
  };
}
export type Period = ReturnType<typeof period>;
const matched = () => ({ n:0, both:0, next:0, independent:0 });
type Pair = ReturnType<typeof matched>;
type Sample = ReturnType<typeof counts> & { eligible:number; returned:number };

function compare(pair:Pair, a:Sample, b:Sample) {
  if (!a.eligible || !b.eligible || !a.attempts || !b.attempts) return;
  const next = b.returned / b.eligible - a.returned / a.eligible;
  const independent = b.solo / b.attempts - a.solo / a.attempts;
  pair.n++;
  pair.next += next;
  pair.independent += independent;
  if (next > 0 && independent > 0) pair.both++;
}
export function changes(a:Period,b:Period) {
  if (a.until-a.from !== a.length || b.until-b.from !== b.length ||
    !a.eligible || !b.eligible || !a.attempts || !b.attempts) return;
  return {
    next:b.returned/b.eligible - a.returned/a.eligible,
    independent:b.solo/b.attempts - a.solo/a.attempts,
  };
}

// Half-open intervals in KST. Aggregate at read time and keep no learner identifiers.
export function learningReview(today = koreaDay()) {
  const cutoff = Math.max(reviewStart, Math.min(today, reviewEnd));
  const weeks = Array.from({length:4}, (_,i) => period(reviewStart+i*7,7,cutoff));
  const halves = [period(reviewStart,14,cutoff),period(reviewStart+14,14,cutoff)];
  const pair = matched(), warm = matched();
  function add(log: Journey & Transfers) {
    const dates = answerDates(log,cutoff-1);
    const first = log.answerDaysV1?.[0];
    const probes = offers(log,cutoff-1);
    function addTo(group:Period) {
      const {from,until} = group;
      const within = (d:number) => d>=from && d<until;
      let active = false;
      const sample = {...counts(), eligible:0, returned:0};
      for (const d of dates) {
        if (!within(d)) continue;
        active = true;
        // Counting the last date would give it less follow-up than other dates.
        if (d+1 >= until) continue;
        sample.eligible++;
        if (dates.has(d+1)) sample.returned++;
      }
      for (const [d,p] of probes) if (within(d)) tally(sample,p);
      if (active) group.active++;
      if (sample.eligible) group.readers++;
      if (sample.attempts) group.respondents++;
      for (const field of Object.keys(sample) as (keyof Sample)[]) group[field] += sample[field];
      if (first && within(first)) {
        for (const [offset,row] of [[1,group.d1],[7,group.d7]] as const) {
          if (first+offset >= cutoff) row.waiting++;
          else {
            row.eligible++;
            if (dates.has(first+offset)) row.returned++;
          }
        }
      }
      return sample;
    }
    const [a,b] = halves.map(addTo);
    const w = weeks.map(addTo);
    compare(pair,a,b);
    compare(warm,w[1],w[3]);
  }
  return {cutoff, weeks, halves, pair, warm, add};
}
export type Review = ReturnType<typeof learningReview>;

export function findings({cutoff, halves:[a,b], pair, weeks, warm}:Review) {
  const delta = changes(a,b);
  if (cutoff < reviewEnd) return {
    title: '아직 관찰 중이에요',
    why: '한국 시간으로 1월 28일부터 두 기간을 비교해요. 오늘과 아직 오지 않은 날은 계산에서 뺐어요.',
    next: '학습한 날과 첫 답 제출 수가 쌓이는지 먼저 확인해 주세요.',
  };
  if (!delta) return {
    title: '함께 올랐는지 판단하기 어려워요',
    why: '어느 한 기간에 다음 날을 관찰할 수 있는 학습일이나 추리 문제 응답이 없어요.',
    next: '7일 전 학습 기록이 있는 아이가 문제를 만났는지, 문제를 보고 답을 내지 않은 경우가 많은지 확인해 보세요.',
  };
  const both = delta.next>0 && delta.independent>0;
  const matchedUp = pair.n && pair.next>0 && pair.independent>0;
  const size = Math.min(a.readers,b.readers,a.respondents,b.respondents,pair.n);
  const later = changes(weeks[1], weeks[3]);
  const reason = [
    !pair.n ? '두 기간 모두 참여한 비교 대상이 없어요.' :
      matchedUp ? '같은 아이들만 봐도 평균이 둘 다 올랐어요.' : '같은 아이들의 평균에서는 두 지표가 함께 오르지 않았어요.',
    size < 5 ? '참여자가 5명 미만인 비교가 있어 한 아이의 영향이 커요.' : '',
    later && (later.next>0 && later.independent>0)!==both ? '첫 주를 빼고 2주와 4주를 비교하면 결론이 달라져요.' : '',
  ].filter(Boolean).join(' ');
  let next = '한 번에 한 가지만 바꿔 보세요. 다음 2주에도 같은 아이들의 두 비율이 유지되는지 확인하세요.';
  if (!pair.n || size < 5 || !warm.n) next = '변경을 서두르지 말고 2주 더 관찰하세요. 같은 아이들의 응답 수와 두 지표가 같은 방향으로 움직이는지 다시 보세요.';
  else if (delta.next<=0) next = '마칠 때 내일 만날 낱말의 그림 한 조각을 보여 주세요. 2주 뒤 다음 날 재방문이 늘고 무단서 정답률도 유지되는지 비교하세요.';
  else if (delta.independent<=0) next = '낱말을 배우고 자기 말로 뜻을 이야기할 기회를 한 번 주세요. 7일 뒤 단서 없이 맞히는 비율과 응답 수를 함께 확인하세요.';
  else if (!matchedUp) next = '새로 시작한 아이와 계속하던 아이를 나눠 같은 기간을 비교하세요. 참여 구성 때문에 생긴 변화인지 확인할 수 있어요.';
  return {title:both ? '전체 기록에서 두 비율이 함께 올랐어요' : '전체 기록에서 두 비율이 함께 오르지는 않았어요', why:reason, next};
}
