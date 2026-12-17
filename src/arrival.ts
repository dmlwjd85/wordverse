import { first } from './lexicon';
import { btn, icon, make, tint, lesson, liveInk } from './ui';
import { refresh } from './icons';
import boat from './boat.svg';
import fish from './fish.svg';

export function arrive(
  stage: HTMLElement,
  resume: string,
  begin: (below?: boolean) => void,
  tone: (rank: number, win?: boolean) => void,
) {
  function start(label: string) {
    stage.replaceChildren();
    stage.className = 'arrival' + (label ? ' returning' : '');
    const lights = make(stage, 'div', 'sky-lights');
    lights.setAttribute('aria-hidden', 'true');
    for (let i = 0; i < 20; i++) {
      const a = make(lights, 'i', i < 2 ? 'meteor' : 'flicker');
      a.style.left = (i < 2 ? [76, 32][i] : ((i * 27.19) % 96) + 2) + '%';
      a.style.top = (i < 2 ? [18, 9][i] : ((i * 17.87) % 43) + 8) + '%';
      a.style.animationDelay = i < 2 ? i * 4.3 + 's' : -i * 0.32 + 's';
    }
    const star = btn(stage, 'wish', label || '별을 깨워 줘', () => (label ? begin() : wake()));
    const face = make(star, 'span', 'wish-face');
    face.setAttribute('aria-hidden', 'true');
    make(face, 'i', 'eye');
    make(face, 'i', 'eye');
    make(face, 'i', 'smile');
    if (!label) make(face, 'span', 'sleep', 'Z');
    const words = make(stage, 'div', 'invitation');
    if (label) {
      make(words, 'h1', '', '우리, 또 만났네!');
      const next = btn(words, 'launch', label, () => begin(), label);
      icon(next, 'chevron-right');
      const again = btn(words, 'rewind', '처음 장면 다시 보기', () => {
        start('');
        stage.querySelector('button')?.focus();
      });
      icon(again, 'rotate-ccw');
      again.append('처음 장면 다시 보기');
    } else {
      make(words, 'h1', '', '쉿, 별이 잠들었어');
      const call = btn(words, 'tap', '별을 톡 눌러 깨워 줘', wake);
      icon(call, 'hand');
      call.append('별을 톡 눌러 깨워 줘');
      const trial = make(words, 'a', 'try-lake', '가입 없이 99일 탐험하기') as HTMLAnchorElement;
      trial.href = '?start=1';
    }
    refresh();
    function wake() {
      tone(3, true);
      stage.className = 'arrival waking';
      star.disabled = true;
      star.setAttribute('aria-hidden', 'true');
      const drop = make(star, 'span', 'drop');
      const letter = make(drop, 'b', '', '수');
      const meaning = make(drop, 'small');
      liveInk(drop, () => {
        tint(letter, first.rank);
        meaning.textContent = first.displayGloss;
      });
      const splashes = make(stage, 'div', 'splashes');
      for (let i = 0; i < 24; i++) {
        const bead = make(splashes, 'i');
        const a = (i / 23 - 0.5) * 2.5;
        const speed = (0.6 + Math.random() * 0.7) * 100;
        bead.style.setProperty('--x', Math.sin(a) * speed + 'px');
        bead.style.setProperty('--y', -Math.cos(a) * speed + 'px');
      }
      words.replaceChildren();
      lesson(make(words, 'p'), '퐁당! 물을 만나 ‘[수/물]’가 됐어.');
      const question = make(words, 'h1', '', '어디로 가 볼까?');
      question.tabIndex = -1;
      question.focus({ preventScroll: true });
      const routes = make(words, 'div', 'routes');
      for (const [i, text] of ['물 위로', '물속으로'].entries()) {
        const b = btn(routes, 'route', text, () => begin(i === 1));
        const img = document.createElement('img');
        img.alt = '';
        img.src = i ? fish : boat;
        b.append(img, text);
      }
      const replay = btn(words, 'rewind', '다시 보기', () => {
        start('');
        stage.querySelector('button')?.focus();
      });
      icon(replay, 'rotate-ccw');
      replay.append('다시 보기');
      refresh();
    }
  }
  start(resume);
}
