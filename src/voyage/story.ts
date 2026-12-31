import { wordRanks } from '../lexicon';
import { btn, colorWord, make } from '../ui';
import { levels, type Level } from './challenge';
import { episodes, storyWord, storyMeaning, storyHanja, choices } from './episodes';
import { pixelModel, runModel } from './pixelModel';

type Host = { back: () => void; enabled: () => boolean; sound: (kind: 'right' | 'candy' | 'boing' | 'win') => void };
// Story play is repeatable, including for new readers. No ticket or reward writes.
export function story(card: HTMLElement, host: Host) {
  let level: Level = 1;
  let voice: SpeechSynthesisUtterance | undefined;
  function stop() {
    if (voice) window.speechSynthesis.cancel();
    voice = undefined;
  }
  function page(title: string, exit: () => void) {
    stop();
    card.replaceChildren();
    card.scrollTop = 0;
    const header = make(card, 'div', 'vstory-head');
    btn(header, 'vstory-back', '돌아가기', exit, '‹ 뒤로');
    make(header, 'b', '', title);
    return header;
  }
  function menu() {
    const header = page('이야기 구조대', host.back);
    make(header, 'small', '', '자유 놀이');
    make(card, 'p', 'vstory-invite', '문장 속 낱말에 뜻을 이어서 멈춘 장면을 움직여 봐!');
    const group = make(card, 'div', 'vstory-levels');
    const info = make(card, 'div', 'vstory-caption');
    const set = (n: Level) => {
      level = n;
      Array.from(group.children).forEach((b, i) => b.setAttribute('aria-pressed', String(i + 1 === n)));
      info.textContent = ['한 글자만 골라 볼까?', '두 글자를 차례로 이어 봐!', '보기가 더 많아져. 천천히 골라 봐!'][
        n - 1
      ];
    };
    levels.forEach((label, i) => btn(group, 'vstory-choice', label, () => set((i + 1) as Level), label));
    set(level);
    episodes.forEach((ep, i) => {
      const b = btn(card, 'vstory-cover', ep.title, () => open(i, 0));
      pixelModel(b, ep.scenes[0].art, 72);
      make(b, 'b', '', ep.title);
      make(b, 'span', '', '›');
    });
  }
  function open(i: number, n: number) {
    const ep = episodes[i],
      scene = ep.scenes[n],
      word = storyWord(scene);
    const header = page(ep.title, menu);
    make(header, 'small', '', `${n + 1} / ${ep.scenes.length}`);
    const stage = make(card, 'div', 'vstory-stage');
    const view = make(stage, 'div', 'vstory-art');
    const canvas = pixelModel(view, scene.art, 154);
    const sceneBox = make(stage, 'div', 'vstory-text');
    const sentence = make(sceneBox, 'div', 'vstory-line');
    const [pre, post] = scene.line.split(word);
    sentence.append(pre);
    const focus = make(sentence, 'strong', 'vstory-key', word);
    sentence.append(post);
    const localVoice = () =>
      window.speechSynthesis?.getVoices().find((v) => v.localService && /^ko([-_]|$)/i.test(v.lang));
    if (host.enabled() && localVoice()) {
      btn(
        sceneBox,
        'vstory-read',
        '문장 듣기',
        () => {
          const v = localVoice();
          if (!v || !host.enabled()) return;
          stop();
          const u = (voice = new SpeechSynthesisUtterance(scene.line));
          u.lang = 'ko-KR';
          u.voice = v;
          u.rate = 0.86;
          u.onend = u.onerror = () => {
            if (voice === u) voice = undefined;
          };
          window.speechSynthesis.speak(u);
        },
        '♪ 문장 듣기',
      );
    }
    const pairs = make(card, 'div', 'vstory-pairs');
    const slots = scene.parts.map((_, k) => {
      const slot = make(pairs, 'div', 'vstory-piece');
      make(slot, 'b', '', word[k]);
      return make(slot, 'span', '', '?');
    });
    const message = make(card, 'div', 'vstory-clue');
    message.setAttribute('role', 'status');
    const buttons = make(card, 'div', 'vstory-options');
    const link = (k: number) => {
      slots[k].textContent = scene.parts[k][0];
      slots[k].parentElement!.className = 'vstory-piece linked';
    };
    const finish = () => {
      view.classList.add('lit');
      focus.replaceChildren();
      colorWord(focus, word, wordRanks(word, storyHanja(scene)));
      runModel(canvas, scene.art);
      const last = n === ep.scenes.length - 1;
      host.sound(last ? 'win' : 'right');
      message.replaceChildren();
      make(message, 'b', '', word + ' · ' + storyMeaning(scene));
      make(message, 'div', '', scene.effect);
      buttons.replaceChildren();
      btn(buttons, 'vstory-choice replay', '다시 보기', () => runModel(canvas, scene.art), '다시 보기');
      const action = last ? '다른 이야기' : '다음 장면 ›';
      btn(buttons, 'vstory-choice next', action, () => (last ? menu() : open(i, n + 1)), action);
    };
    const ask = (k: number) => {
      slots[k].parentElement!.classList.add('now');
      message.textContent = (k === 0 ? scene.call + ' ' : '이제 마지막 조각! ') + `‘${word[k]}’에 이을 뜻은?`;
      buttons.replaceChildren();
      for (const meaning of choices(scene.parts[k], level === 3)) {
        const b = btn(
          buttons,
          'vstory-choice',
          meaning,
          () => {
            if (meaning !== scene.parts[k][0]) {
              b.disabled = true;
              message.textContent = scene.clue;
              host.sound('boing');
              return;
            }
            link(k);
            if (level === 1 || k === 1) return finish();
            host.sound('candy');
            ask(1);
          },
          meaning,
        );
      }
    };
    if (level === 1) link(1);
    ask(0);
  }
  menu();
  return stop;
}
