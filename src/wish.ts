import { cancelStudy, studyDelay } from './activity';
import { beginReading } from './ambience';
import { btn, icon, make } from './ui';
import { shuffleLines } from './wishLines';
import './wish.css';

const draw = shuffleLines();
let stop: (() => void) | undefined;
export function stopWish() {
  stop?.();
  stop = undefined;
}

// Each tap owns the sound and its own timers. A stale network response must
// never speak over another tap, a lesson, or a new user's welcome screen.
function voice(id: string, play?: () => void, reset?: () => void) {
  const speaker = beginReading();
  const jobs: number[] = [];
  let started = false;
  function animate() {
    if (stop !== cleanup || started) return;
    started = true;
    play?.();
    jobs.push(studyDelay(stopWish, 3450));
  }
  function cleanup() {
    jobs.forEach(cancelStudy);
    speaker?.stop();
    reset?.();
  }
  stop = cleanup;
  if (!speaker) return animate();
  // Don't hold the visual response for a slow connection.
  jobs.push(studyDelay(animate, 260));
  // 브라우저가 예전 녹음을 일주일까지 기억하므로, 다시 녹음하면 숫자를 올린다.
  void speaker.say(import.meta.env.BASE_URL + 'audio/wish/' + id + '.mp3?v=2').then(clip => {
    if (stop !== cleanup) return;
    animate();
    if (clip) clip.onended = speaker.stop;
    else speaker.stop();
  });
}

let introduced = false;
function inviteToLogIn(container: HTMLElement) {
  const home = container.closest<HTMLElement>('#malbit-home')!;
  const guide = btn(container, 'wish-login', '로그인 또는 회원가입하고 내 별 이어서 모으기', () => {
    if (!home.classList.contains('guest-ready')) return;
    stopWish();
    const dialog = home.querySelector<HTMLDialogElement>('.family')!;
    const account = home.querySelector<HTMLButtonElement>('.account')!;
    account.click();
    if (dialog.open) {
      voice('login');
      dialog.addEventListener('close', stopWish, { once: true });
    }
  });
  guide.setAttribute('aria-haspopup', 'dialog');
  make(guide, 'span', '', '내 별, 이어서 모을까?');
  const invite = make(guide, 'strong', '', '로그인 · 가입');
  icon(invite, 'chevron-right');
}

// Direct links from the lab can skip the lake. Keep the reminder in the
// document flow, once on the first question only, with no modal on arrival.
export function inviteOnShortcut(area: HTMLElement) {
  if (introduced) return;
  introduced = true;
  const strip = make(area, 'div', 'wish-reminder');
  inviteToLogIn(strip);
  const dismiss = btn(strip, 'close-reminder', '로그인 안내 닫기', () => strip.remove());
  icon(dismiss, 'x');
}

export function befriend(stage: HTMLElement, star: HTMLButtonElement, title: HTMLElement) {
  const face = star.querySelector<HTMLElement>('.wish-face')!;
  const halo = make(star, 'span', 'wish-dust');
  halo.setAttribute('aria-hidden', 'true');
  introduced = true;
  inviteToLogIn(stage);
  const idle = stage.classList.contains('returning') ? '우리, 또 만났네!' : '별을 톡톡 눌러 봐!';
  title.setAttribute('aria-live', 'polite');
  title.setAttribute('aria-atomic', 'true');
  star.onclick = () => {
    stopWish();
    const [id, line, particle, delay] = draw();
    const reset = () => {
      delete star.dataset.act;
      halo.replaceChildren();
      title.textContent = idle;
    };
    stage.classList.add('befriended');
    face.querySelector('.sleep')?.remove();
    star.setAttribute('aria-label', '별과 한 번 더 놀기');
    title.textContent = line;
    // The star's touch target stays put, even during a shooting-star flight.
    voice(id, () => {
      star.dataset.act = id;
      halo.style.setProperty('--burst', delay + 'ms');
      for (let n = 0; n < 12; n++) {
        const bit = make(halo, 'i', '', particle);
        const angle = n * Math.PI / 6;
        const reach = n % 2 ? 62 : 78;
        bit.style.setProperty('--dx', Math.cos(angle) * reach + '%');
        bit.style.setProperty('--dy', Math.sin(angle) * reach + '%');
        bit.style.setProperty('--lag', (n % 4) * 48 + 'ms');
        bit.style.setProperty('--hue', String(n * 30));
      }
    }, reset);
  };
}
