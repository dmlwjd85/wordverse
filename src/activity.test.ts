import { afterEach, expect, it, vi } from 'vitest';

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.resetModules();
});

async function setup() {
  vi.useFakeTimers();
  const win = Object.assign(new EventTarget(), {
    setTimeout,
    clearTimeout,
    requestAnimationFrame: (fn: () => void) => setTimeout(fn, 16),
    cancelAnimationFrame: clearTimeout,
  });
  const doc = Object.assign(new EventTarget(), { hidden: false, hasFocus: () => true });
  vi.stubGlobal('window', win);
  vi.stubGlobal('document', doc);
  const onChange = vi.fn();
  const activity = await import('./activity');
  activity.setupActivity({ classList: { toggle: vi.fn() } } as unknown as HTMLElement, onChange);
  return { win, doc, onChange, ...activity };
}

it('창과 화면이 모두 돌아온 뒤에만 남은 시간부터 재생한다', async () => {
  const { win, doc, onChange, studyDelay, studyFrame, activityNow } = await setup();
  const next = vi.fn(),
    frame = vi.fn();
  studyDelay(next, 1550);
  vi.advanceTimersByTime(550);
  studyFrame(frame);
  win.dispatchEvent(new Event('blur'));
  const time = activityNow();
  doc.hidden = true;
  doc.dispatchEvent(new Event('visibilitychange'));
  win.dispatchEvent(new Event('focus'));
  vi.advanceTimersByTime(60000);
  expect(activityNow()).toBe(time);
  expect(frame).not.toHaveBeenCalled();
  expect(next).not.toHaveBeenCalled();
  doc.hidden = false;
  doc.dispatchEvent(new Event('visibilitychange'));
  vi.advanceTimersByTime(999);
  expect(next).not.toHaveBeenCalled();
  expect(frame).toHaveBeenCalledWith(time + 16);
  vi.advanceTimersByTime(1);
  expect(next).toHaveBeenCalledTimes(1);
  expect(onChange.mock.calls).toEqual([[true], [false]]);
});

it('페이지 보관 중에는 진행하지 않고 취소한 타이머는 복귀해도 실행하지 않는다', async () => {
  const { win, doc, onChange, studyDelay, cancelStudy } = await setup();
  const next = vi.fn();
  const job = studyDelay(next, 120);
  win.dispatchEvent(new Event('pagehide'));
  doc.dispatchEvent(new Event('freeze'));
  cancelStudy(job);
  studyDelay(next, 60);
  win.dispatchEvent(new Event('pageshow'));
  vi.advanceTimersByTime(4000);
  expect(next).not.toHaveBeenCalled();
  doc.dispatchEvent(new Event('resume'));
  win.dispatchEvent(new Event('pageshow'));
  vi.advanceTimersByTime(1000);
  expect(next).toHaveBeenCalledTimes(1);
  expect(onChange.mock.calls).toEqual([[true], [false]]);
});
