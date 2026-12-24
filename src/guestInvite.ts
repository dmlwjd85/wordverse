import { btn, make } from './ui';
import './guestInvite.css';

type Route = 'login' | 'signup';
const dismissed = 'malbit:pause-invite';
export function inviteToContinue(area: HTMLElement, sample?: () => boolean) {
  if (!sample) {
    try {
      if (sessionStorage.getItem(dismissed)) return;
    } catch {
      /* Dismiss for this screen alone. */
    }
  }
  const home = area.closest<HTMLElement>('#malbit-home')!;
  const box = make(area, 'aside', 'keep-stars');
  box.setAttribute('aria-label', '탐험 기록 이어 가기');
  const line = make(box, 'div', 'keep-message');
  const sparkle = make(line, 'span', 'keep-star');
  sparkle.setAttribute('aria-hidden', 'true');
  const words = make(line, 'div');
  make(
    words,
    'strong',
    '',
    sample ? '방금 찾은 두 낱말, 간직할까?' : '오늘 모은 별, 네 우주에 담아 둘까?',
  );
  make(words, 'p', '', '로그인하거나 회원가입하고 이어 가자!');
  const buttons = make(box, 'div', 'keep-choices');
  const go = (route: Route) => {
    if (!home.classList.contains('guest-ready')) return;
    if (sample && !sample()) {
      const text = words.querySelector('p')!;
      text.setAttribute('role', 'alert');
      text.textContent = '체험 기록을 옮기려면 브라우저에서 저장을 허용해 줘.';
      return;
    }
    if (route === 'signup') location.assign('/picbook/signup?universe=1');
    else if (sample) location.assign('?start=1&login=1');
    else home.querySelector<HTMLButtonElement>('.account')?.click();
  };
  btn(buttons, 'keep-login', '로그인하고 이어 가기', () => go('login'), '로그인');
  btn(buttons, 'keep-join', '회원가입하고 이어 가기', () => go('signup'), '회원가입');
  btn(
    box,
    'keep-close',
    '이어 가기 안내 닫기',
    () => {
      box.remove();
      if (!sample) {
        try {
          sessionStorage.setItem(dismissed, '1');
        } catch {
          /* No tab storage. */
        }
      }
    },
    '×',
  );
}
