import { guestKey, confirmSeen, measuring, privacyMode, setMeasuring } from './lib/guestKey';
import { make, btn } from './ui';

type Write = (id: string, day: number, done: number, first: boolean) => Promise<void>;

// Preserve the furthest day even when replaying day one. A sample alone is
// tracked separately as day zero and cannot count as a completed lesson.
export function reach(steps: number[], day: number, trial: boolean) {
  if (trial) return { day: 0, done: 0 };
  const free = steps.slice(0, 99);
  return { day: Math.max(day, free.findLastIndex((n) => n > 0) + 1), done: free.lastIndexOf(6) + 1 };
}

export function recorder(write: Write) {
  let queue = Promise.resolve();
  let retryAt = 0;
  return (day: number, done: number) => {
    queue = queue
      .then(async () => {
        if (Date.now() < retryAt) return;
        const key = guestKey(true);
        if (!key) return;
        const high = Math.max(key.day, day);
        const finished = Math.max(key.done, done);
        if (key.sent && Date.now() - key.sent < 45000 && high === key.day && finished === key.done) return;
        if (!key.sent) {
          try {
            await write(key.id, high, finished, true);
            confirmSeen(key.id, high, finished);
            return;
          } catch {
            // Another tab may have created the document. Never reset firstAt.
            if (guestKey()?.id !== key.id) return;
          }
        }
        await write(key.id, high, finished, false);
        confirmSeen(key.id, high, finished);
      })
      .catch(() => {
        // Back off if the network or server rules are unavailable.
        retryAt = Date.now() + 60000;
      });
    return queue;
  };
}

export function measurementControl(area: HTMLElement) {
  const block = make(area, 'details', 'study-privacy');
  const title = make(block, 'summary');
  make(
    block,
    'p',
    '',
    '비회원 이용 통계에는 무작위 브라우저 번호, 첫 응답과 최근 응답 시각, 진도, 가입·로그인 여부와 시각만 보내요. 이름과 답안은 보내지 않아요. 꺼도 탐험 기록은 이 기기에 남아요.',
  );
  const button = btn(block, 'chip', '통계 설정', () => {
    setMeasuring(!measuring());
    refresh();
  });
  function refresh() {
    const state = measuring();
    title.textContent = '비회원 이용 통계 · ' + (state ? '켜짐' : '꺼짐');
    button.hidden = privacyMode();
    button.textContent = state ? '이 브라우저에서 통계 끄기' : '이 브라우저에서 통계 켜기';
    button.setAttribute('aria-label', button.textContent);
  }
  refresh();
}
