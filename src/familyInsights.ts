import { answerDates, type Journey } from './journey';
import { koreaDay } from './studyVisits';
import { counts, offers, tally, type Transfers, type Probe } from './transfer';
import { transferByWord } from './transferCards';

export function familyInsights(log: Journey & Transfers, today = koreaDay()) {
  const days = answerDates(log, today);
  const probes = offers(log, today);
  function week(from: number) {
    const marks = Array.from({ length: 7 }, (_, i) => days.has(from + i));
    const stats = counts();
    for (const [day, p] of probes) if (day >= from && day < from + 7) tally(stats, p);
    return { from, marks, active: marks.filter(Boolean).length, ...stats };
  }
  const previous = week(today - 14), recent = week(today - 7);
  const current = probes.get(today);
  const submitted = (p?:Probe) => p?.result === 'right' || p?.result === 'wrong';
  const last = [...probes.values()].reverse().find(p => submitted(p));
  const card = last && transferByWord.get(last.word);
  const daily = submitted(current)
    ? '뜻 탐정에서 ' + (current!.hint ? '단서를 열고 답했어요.' : '단서 없이 답했어요.')
    : '';
  const status = (days.has(today) ? '기본편에서 답을 확인했어요.' : '기본편 답 확인 기록이 아직 없어요.') +
    (daily ? ' ' + daily : '');
  function insight() {
    if (!recent.attempts) {
      if (recent.known || recent.skipped || recent.unanswered)
        return '새 낱말을 만났지만 채점할 첫 답은 없어요. 아는 말과 건너뛴 문제, 답하지 않은 문제는 빼고 봐요.';
      if (!recent.active && !days.has(today))
        return '함께 낱말 하나를 골라 보세요. 답을 확인한 날부터 여기에 기록이 쌓여요.';
      return '7일 전에 배운 뜻과 연결되는 새 낱말이 있으면 뜻 탐정 문제가 나와요. 오늘 푼 문제는 내일 비교에 들어가요.';
    }
    if (previous.attempts >= 3 && recent.attempts >= 3) {
      const diff = recent.solo * previous.attempts - previous.solo * recent.attempts;
      if (diff > 0) return '지난 7일보다 단서 없이 첫 답을 맞힌 비율이 높아졌어요. 어떤 글자가 도움이 됐는지 들어 보세요.';
    }
    if (recent.helpRight)
      return '단서를 보고 뜻을 찾아낸 문제가 ' + recent.helpRight + '개 있어요. 어떤 힌트가 도움이 됐는지 물어보세요.';
    if (recent.solo) return '스스로 뜻을 짐작해 맞힌 말이 있어요. 어떻게 알아냈는지 아이의 말로 들어 보세요.';
    return '처음 만난 말은 낯설 수 있어요. 아는 글자 하나를 먼저 찾고 함께 뜻을 이어 보세요.';
  }
  // Never reveal a pending question or a future answer to a family.
  const talk = card ? {
    word: card.word,
    when: koreaDay(last.shown),
    question: '“‘' + card.word + '’에서 ‘' + card.sense[0] + '’은 무슨 뜻이었지? 이 말이 어울리는 장면을 그려 볼까?”',
    helper: '‘' + card.sense[0] + '’에 담긴 뜻은 ‘' + card.sense.slice(1) + '’이에요. ‘' + card.word + '’은 ‘' + card.choices[0] + '’이라는 뜻이에요.',
  } : undefined;
  return { today, previous, recent, status, insight: insight(), talk };
}
