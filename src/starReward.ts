import type { Coins } from './coins';
import type { StarGame } from './starGame';
import type { rewardWord } from './rewardWord';
import { make, btn, colorWord, liveInk } from './ui';
import './starReward.css';

function passbook(parent: HTMLElement) {
  const art = make(parent, 'span', 'reward-art');
  art.setAttribute('aria-hidden', 'true');
  const book = make(art, 'span', 'reward-book');
  make(book, 'span', 'reward-pages');
  make(book, 'span', 'reward-cover', '별 통장');
  const flight = make(art, 'span', 'reward-flight');
  make(flight, 'span', 'reward-star');
  for (let i = 0; i < 6; i++) {
    const spark = make(art, 'span', 'reward-spark', '✦');
    spark.style.setProperty('--turn', i * 60 + 12 + 'deg');
  }
}

// The server has already credited these stars. Animation, dismiss and navigation
// never touch the purse or advance a game.
export function starReward(root: HTMLElement, { added, have }: Coins, game?: StarGame, word?: ReturnType<typeof rewardWord>) {
  const notice = make(root, 'aside', 'coin-notice');
  notice.setAttribute('aria-label', '놀이터 별 적립');
  passbook(notice);
  const text = make(notice, 'div', 'reward-text');
  text.setAttribute('role', 'status');
  if (word) {
    const term = make(text, 'b', 'reward-word');
    term.setAttribute('aria-label', '오늘 배운 낱말 ' + word.word);
    liveInk(term, () => {
      term.replaceChildren();
      colorWord(term, word.word, word.tones());
    });
  }
  make(text, 'strong', '', '놀이터 별 ' + added + '개를 받았어!');
  make(text, 'span', '', '내 통장에 지금 ' + have + '개' + (game ? ' · ' + game.title : ''));
  const go = make(notice, 'a', 'reward-link',
    game ? '방금 하던 게임으로 돌아가기' : '놀이터 가기') as HTMLAnchorElement;
  go.href = game?.path ?? '/playground/';
  const close = btn(notice, 'reward-close', '별 적립 안내 닫기', () => clear(), '×');
  let dismissed = false;
  let docked = false;
  const timer = window.setTimeout(() => {
    if (docked || dismissed) return;
    if (notice.matches(':focus-within, :hover')) {
      notice.addEventListener('focusout', hide);
      notice.addEventListener('pointerleave', hide);
    } else hide();
  }, 9000);
  function hide() {
    if (!docked && !notice.matches(':focus-within, :hover')) notice.remove();
  }
  function clear() {
    dismissed = true;
    window.clearTimeout(timer);
    notice.remove();
  }
  return {
    clear,
    dock(slot: HTMLElement, justCredited: boolean) {
      if (!game || dismissed || docked) return;
      docked = true;
      window.clearTimeout(timer);
      notice.classList.add('reward-docked');
      // A slow save may be confirmed after the child has opened the recap.
      // Play there once, without replaying the flight on a normal transition.
      if (!justCredited) notice.classList.add('reward-settled');
      close.remove();
      slot.append(notice);
    },
  };
}
