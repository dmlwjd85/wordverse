// Count only foreground time for study animations and automatic reading.
// Account sync, dictionary updates and genuine wall-clock events stay independent.
let stoppedAt: number | undefined;
let elapsedAway = 0;
export const isInactive = () => stoppedAt !== undefined;
export const activityNow = () => (stoppedAt ?? performance.now()) - elapsedAway;
type Job = { arm: () => void; cancel?: () => void };
const jobs = new Map<number, Job>();
let serial = 0;

function schedule(run: () => void, delay?: number) {
  const id = ++serial;
  const due = activityNow() + (delay ?? 0);
  const job: Job = {
    arm() {
      function fire() {
        if (isInactive() || !jobs.delete(id)) return;
        run();
      }
      if (delay === undefined) {
        const handle = window.requestAnimationFrame(fire);
        job.cancel = () => window.cancelAnimationFrame(handle);
      } else {
        const handle = window.setTimeout(fire, Math.max(0, due - activityNow()));
        job.cancel = () => window.clearTimeout(handle);
      }
    },
  };
  jobs.set(id, job);
  if (!isInactive()) job.arm();
  return id;
}

export const studyFrame = (run: (time: number) => void) => schedule(() => run(activityNow()));
export const studyDelay = (run: () => void, delay: number) => schedule(run, delay);
export function cancelStudy(id: number) {
  jobs.get(id)?.cancel?.();
  jobs.delete(id);
}

export function setupActivity(root: HTMLElement, onChange: (paused: boolean) => void) {
  let away = false;
  let frozen = false;
  let blurred = !document.hasFocus();
  let animations: Animation[] = [];
  function update() {
    const paused = away || frozen || blurred || document.hidden;
    if (paused === isInactive()) return;
    if (paused) {
      stoppedAt = performance.now();
      for (const job of jobs.values()) job.cancel?.();
      animations = (root.getAnimations?.({ subtree: true }) ?? []).filter(
        (a) => a.playState === 'running' && !('animationName' in a) && !('transitionProperty' in a),
      );
      for (const a of animations) a.pause();
    } else {
      elapsedAway += performance.now() - stoppedAt!;
      stoppedAt = undefined;
      for (const job of jobs.values()) job.arm();
      for (const a of animations) if (a.playState === 'paused') a.play();
      animations = [];
    }
    root.classList.toggle('activity-paused', paused);
    onChange(paused);
  }
  function checkFocus() {
    blurred = !document.hasFocus();
    update();
  }
  window.addEventListener('blur', () => {
    blurred = true;
    update();
  });
  window.addEventListener('focus', checkFocus);
  window.addEventListener('pagehide', () => {
    away = true;
    update();
  });
  window.addEventListener('pageshow', () => {
    away = false;
    checkFocus();
  });
  document.addEventListener('visibilitychange', checkFocus);
  document.addEventListener('freeze', () => {
    frozen = true;
    update();
  });
  document.addEventListener('resume', () => {
    frozen = false;
    checkFocus();
  });
  window.addEventListener(
    'pointerdown',
    () => {
      if (blurred) checkFocus();
    },
    true,
  );
  update();
}
