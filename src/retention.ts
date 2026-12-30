import { firstWindow, koreaDay, type Visits } from './studyVisits';
import { journeyStats, type Journey } from './journey';
import { transferStats, type Transfers } from './transfer';
import { friendDays, type FriendVisits } from './friendVisits';
import { compareReplies, replyGroups, type ReplyStats } from './replyStats';
import { learningReview } from './learningReview';

export const targets = [1, 7, 30, 100] as const;
export const dateLabel = (day: number) => new Date(day * 86400000).toISOString().slice(0, 10);
export function cohort() {
  return {
    count: 0,
    rates: targets.map(offset => ({ offset, eligible: 0, returned: 0, next: 0 })),
  };
}
export function retention(today = koreaDay()) {
  const journey=journeyStats(today);
  const transfer=transferStats(today);
  const review=learningReview(today);
  const answers = new Map<string, ReturnType<typeof cohort>>();
  const study = new Map<string, ReturnType<typeof cohort>>();
  const app = new Map<string, ReturnType<typeof cohort>>();
  const friends = new Map<string, { tapped: number; learned: number }>();
  const replies = new Map<string, ReturnType<typeof replyGroups>>();
  const ongoing = { tapped: 0, learned: 0 };
  function countTaps(record: FriendVisits) {
    const { friendDaysV1 } = friendDays(today, record.friendDaysV1);
    for (const [date, [tap, lesson]] of Object.entries(friendDaysV1 ?? {})) {
      if (!tap) continue;
      const day = Number(date);
      if (day === today) {
        ongoing.tapped++;
        if (lesson > tap) ongoing.learned++;
        continue;
      }
      for (const key of ['', dateLabel(day).slice(0, 7)]) {
        const group = friends.get(key) ?? { tapped: 0, learned: 0 };
        group.tapped++;
        if (lesson > tap) group.learned++;
        friends.set(key, group);
      }
    }
  }
  function count(groups: typeof app, days: number[]) {
    const first = days[0];
    if (!first) return;
    for (const key of ['', dateLabel(first).slice(0, 7)]) {
      const group = groups.get(key) ?? cohort();
      groups.set(key, group);
      group.count++;
      for (const row of group.rates) {
        const target = first + row.offset;
        // Include a child only after the entire return date has elapsed in Korea.
        if (target >= today) {
          if (!row.next || row.next > target + 1) row.next = target + 1;
          continue;
        }
        row.eligible++;
        if (days.includes(target)) row.returned++;
      }
    }
  }
  return {
    today, study, app, friends, ongoing, replies,
    flow:journey.flow,answers,transfer,review,
    add(record: Visits & FriendVisits & ReplyStats & Journey & Transfers, includeJourney=true) {
      if (includeJourney) {
        transfer.add(record);
        review.add(record);
        journey.add(record);
        count(answers,firstWindow(today,record.answerDaysV1));
      }
      compareReplies(replies,record,today);
      countTaps(record);
      count(study, firstWindow(today, record.studyStartV1, record.studyDaysV1));
      count(app, firstWindow(today, record.appDaysV1));
    },
  };
}
export type Retention = ReturnType<typeof retention>;
export function percent(returned: number, eligible: number) {
  if (!eligible) return '—';
  if (returned && 100 * returned / eligible < 0.05) return '<0.1%';
  if (returned < eligible && 100 * returned / eligible >= 99.95) return '>99.9%';
  return Number((100 * returned / eligible).toFixed(1)) + '%';
}
