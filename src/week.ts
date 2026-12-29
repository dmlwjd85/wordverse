import { wordKey } from './lexicon';
import { bridges, infer } from './inference';
import { weeklyQuestion, presentTransfer } from './transferView';
import type { Action } from './journey';
import './inference.css';
import { deskButton } from './hunterDesk';
import { measurementControl } from './guestStudy';
import { inviteToContinue } from './guestInvite';
import { invite, fragments, memoryGame } from './curiosity';
import { solved, missed, hintUsed, noteAttempt, rememberRoot } from './insights';
import { constellationWords, skyWord, showSky } from './constellation';
import { teenCourse } from './teen';
import { teenStatus } from './teenSchedule';
import { answerReading, prepareAnswer, stopAnswerReading } from './answerReading';
import { confirmAnswer, markRetry, recall, sentenceGuide, shuffled } from './answers';
import { definitionFor } from './expedition';
import { generalCourse } from './general';
import { adultStatus } from './adultProgress';
import { freeDays, courseAccess, type Access } from './access';
import { branchPages, rowFor } from './connections';
import type { Word } from './words';
import './week.css';
import './question.css';
import { inviteOnShortcut } from './wish';
import { moving } from './motion';
import { fly } from './flight';
import { refresh } from './icons';
import type { Sense } from './lexicon';
import { reading, readAloud, lessonText, soundChoice } from './lesson';

import {
  chapters,
  earnedFrom,
  nextMilestone,
  totalStars,
  monthFor,
  loadLetter,
  firstLesson,
  orderMissions,
  loadDay,
  readLog,
  days,
  regions,
  type Day,
  type Mission,
} from './expedition';
import { art } from './sky';
import { btn, icon, make, tint, lesson, liveInk } from './ui';
import { landscape } from './landscape';
import { places } from './places';
import { decorate, friendNote, invite as planetInvite, lastIsland } from './planet';
import { planets, unlocked, finishedPlanet } from './planetStory';
import { deliverFromHome, openKeepsake, type BookMode } from './planetBook';
import { greeting } from './planetGreeting';
import { morning } from './planetMorning';
import { morningView } from './morningView';

const trialLength = 2;
interface WeekActions {
  home: () => void;
  greet?: boolean;
  reply?: (sent: boolean) => void;
  guestAttempt?: (index: number) => void;
  track?: (day:number,slot:number,action:Action) => boolean;
  storeTransfer?: () => void;
  trial?: { exit: () => void; next: () => void; carry?: () => boolean };
  save: () => void;
  allMeanings: (ch: string, root: string) => void;
  collect: (stars: Sense[], row?: Word) => { added: Sense[]; count: number };
  follow: (row: Word) => void;
  explore: (star: Sense) => void;
  tone: (rank: number, win?: boolean) => void;
}

let log = readLog(null);
let access: Access = 'free';
let previewing = false;
const permissions = () => courseAccess(access, log);
export function setWeekLog(book: typeof log, mode: Access = 'free', preview = false) {
  log = book;
  access = mode;
  previewing = preview;
}
export const progress = {
  get recordable() {
    return !previewing;
  },
  canOpen: (i: number) => permissions().canOpen(i),
  get general() {
    return permissions().generalUnlocked || (access === 'master' && previewing);
  },
  get adult() {
    return permissions().adultUnlocked || (access === 'master' && previewing);
  },
  get next() {
    return permissions().next;
  },
  get resume() {
    if (!log.steps.some(Boolean)) return '';
    if (this.next === undefined) {
      if (!this.adult) return '청소년편 ' + (teenStatus(log).next + 1) + '일 차로';
      if (!adultStatus(log).finished) return '성인편 이어가기';
      if (!adultStatus(log, true).finished) return '성인 교양편 이어가기';
      return '내가 완성한 별자리 보기';
    }
    return this.next + 1 + '일 차 ' + (log.steps[this.next] ? '이어서 탐험하기' : '탐험 시작하기');
  },
};

function record(day: number, count: number) {
  log.last = day;
  if (day === 99 && count === 3) log.day100Word ??= '동물';
  log.steps[day] = Math.max(count, log.steps[day]);
}
const skins = days.map((_, i) => [0, 1, 2, 4, 3, 6, 5][i % 7]);
const complete = (day: number) => log.steps[day] === days[day].count;
function planet(parent: HTMLElement, day: number) {
  const orb = make(parent, 'span', 'satellite');
  orb.style.backgroundImage = 'url(' + art[skins[day]] + ')';
  return orb;
}

export function mountWeek(
  panel: HTMLElement,
  actions: WeekActions,
  day?: number,
  below?: boolean,
  entry?: { month: number; book: boolean; planet?: boolean },
  openGeneral: boolean | 'teen' | 'culture' = false,
) {
  const host = panel.parentElement!;
  const dayIndex = day;
  let welcome = actions.greet && !actions.trial && !previewing && !entry?.book ? greeting(log) : undefined;
  const feedback = host.querySelector<HTMLElement>('.live')!;
  function scene(mode: string, index?: number) {
    stopAnswerReading();
    landscape(host);
    panel.replaceChildren();
    panel.scrollTop = 0;
    panel.dataset.sky = String(index ?? 'chart');
    const area = make(panel, 'section', 'expedition ' + mode);
    return area;
  }
  function title(parent: HTMLElement, label: string) {
    const h = lesson(make(parent, 'h1', 'trip-title'), label);
    h.tabIndex = -1;
    h.focus({ preventScroll: true });
    return h;
  }
  function navigate(label: string, parent: HTMLElement, next: () => void) {
    const b = btn(parent, 'launch', label, next, label);
    icon(b, 'chevron-right');
    return b;
  }
  function nextChapter() {
    const area = scene('camp', freeDays - 1);
    title(area, '99일 차까지 별을 모았어!');
    const signed = !!host.closest('.signed-in');
    make(
      area,
      'p',
      'chart-note',
      signed
        ? '100일 차부터는 가족 이용권이나 학교 코드로 이어 갈 수 있어요.'
        : '회원가입하고 나만의 우주를 완성해 볼래? 이 기기의 탐험 기록을 내 우주로 옮길 수 있어.',
    );
    if (signed) navigate('이용권 안내 · 쿠폰 등록', area, () => location.assign('/picbook/passes/'));
    else {
      navigate('로그인하고 이어 가기', area, () => host.closest('#malbit-home')?.querySelector<HTMLButtonElement>('.account')?.click());
      btn(area, 'rewind', '이용권 안내', () => location.assign('/picbook/passes/'), '이용권 안내');
      btn(area, 'rewind', '회원가입하고 이어 가기', () => location.assign('/picbook/signup?universe=1'), '회원가입하고 이어 가기');
    }
    btn(
      area,
      'rewind',
      '학교 코드 등록',
      () => location.assign('/picbook/school/'),
      '학교 코드 등록',
    );
    btn(area, 'rewind', '모은 별 다시 보기', chart, '모은 별 다시 보기');
    refresh();
  }
  function travel(i: number, from: HTMLElement) {
    if (i === freeDays && permissions().boundary) return nextChapter();
    if (!progress.canOpen(i)) return chart();
    actions.tone(2, true);
    fly(
      host,
      skins[i],
      () => {
        if (from.isConnected) void launch(i);
      },
      from,
    );
  }
  const homeRegion = () =>
    days[permissions().boundary ? freeDays - 1 : (progress.next ?? log.last)].region;
  const chapterOpen = (m: number) => !!chapters[m] && progress.canOpen(chapters[m].start);
  let region = entry && chapterOpen(entry.month) ? chapters[entry.month].region : homeRegion();
  function chapterBar(area: HTMLElement, month: number, visit: (month: number) => void) {
    const bar = make(area, 'div', 'chapter-bar');
    const prev = btn(bar, 'only', '이전 챕터', () => visit(month - 1));
    prev.disabled = !chapterOpen(month - 1);
    icon(prev, 'chevron-left');
    const range = make(bar, 'select', 'trip-range') as HTMLSelectElement;
    range.setAttribute('aria-label', '챕터 선택');
    chapters.forEach((c, j) => {
      const locked = !chapterOpen(j);
      const label = j + 1 + '장 · ' + (locked ? '잠김' : c.title);
      const option = new Option(label, String(j + 1), false, j === month);
      option.disabled = locked;
      range.add(option);
    });
    range.onchange = () => {
      const selected = Number(range.value) - 1;
      if (chapterOpen(selected)) visit(selected);
      else range.value = String(month + 1);
    };
    const next = btn(bar, 'only', '다음 챕터', () => visit(month + 1));
    next.disabled = !chapterOpen(month + 1);
    icon(next, 'chevron-right');
  }
  async function readBook(month: number, focus?: number) {
    if (!chapterOpen(month)) return chart();
    region = chapters[month].region;
    const area = scene('letters');
    const line = make(area, 'div', 'letter-actions');
    btn(line, 'rewind', '탐험 지도로 돌아가기', chart, '‹ 탐험 지도');
    make(line, 'span', 'trip-caption', '비춤 우주와 열두 개의 편지');
    chapterBar(area, month, readBook);
    const label = make(area, 'p', 'loading', '편지를 펼치는 중…');
    refresh();
    try {
      const letter = await loadLetter(month);
      if (!area.isConnected) return;
      label.remove();
      title(area, letter.title);
      const gate = permissions();
      const toolbar = gate.full ? make(area, 'div', 'letter-actions') : undefined;
      const notice = make(
        area,
        'small',
        'copy-notice',
        gate.full || gate.finished
          ? '읽고 싶은 문장을 누르면 그날의 탐험이 열려.'
          : '여섯 문제를 맞힐 때마다 편지가 한 줄 더 열려.',
      );
      notice.setAttribute('role', 'status');
      if (toolbar) {
        function copy(text: string) {
          if (!area.isConnected || !permissions().full) return;
          if (!navigator.clipboard) return save(text, '비춤.txt', 'text/plain');
          void navigator.clipboard
            .writeText(text)
            .then(() => (notice.textContent = '복사했어요.'))
            .catch(() => save(text, '비춤.txt', 'text/plain'));
        }
        function save(data: string, name: string, type: string) {
          if (!area.isConnected || !permissions().full) return;
          const href = URL.createObjectURL(new Blob([data], { type: type + ';charset=utf-8' }));
          const link = document.createElement('a');
          link.download = name;
          link.href = href;
          link.click();
          setTimeout(() => URL.revokeObjectURL(href), 30000);
          notice.textContent = '파일을 준비했어요.';
        }
        btn(
          toolbar,
          'region',
          '이 장 문장 복사',
          () => copy(letter.days.map((p) => lessonText(p.line).text).join('\n')),
          '이 장 복사',
        );
        async function bundle(all: boolean) {
          if (!area.isConnected || !permissions().full) return;
          notice.textContent = '열두 장을 모으고 있어요…';
          try {
            const { exportLetters } = await import('./bookExport');
            const data = await exportLetters();
            if (!area.isConnected) return;
            if (all)
              copy(
                data.chapters
                  .map(
                    (c) => c.chapter + '장 ' + c.title + '\n' + c.pages.map((p) => p.text).join('\n'),
                  )
                  .join('\n\n'),
              );
            else save(JSON.stringify(data, null, 2), 'wordverse-picbook-v1.json', 'application/json');
          } catch {
            notice.textContent = '파일을 만들지 못했어요. 연결을 확인해 주세요.';
          }
        }
        btn(toolbar, 'region', '365일 전체 원고 복사', () => void bundle(true), '전체 복사');
        btn(
          toolbar,
          'region',
          '픽쳐북용 낱말과 문장 데이터 받기',
          () => void bundle(false),
          '픽쳐북용 JSON',
        );
      }
      const story = make(area, 'div', 'letter-pages');
      for (const page of letter.days) {
        if (!gate.canOpen(page.id - 1)) break;
        const row = btn(story, 'letter-page', page.id + '일 차 탐험', () => void launch(page.id - 1));
        make(row, 'small', '', page.id + '일');
        const text = lesson(make(row, 'span'), page.line);
        row.setAttribute('aria-label', page.id + '일 차 ' + text.textContent);
        if (complete(page.id - 1)) row.classList.add('read');
        if (page.id === focus) row.setAttribute('aria-current', 'true');
      }
      if (chapterOpen(month + 1)) navigate('다음 편지', area, () => void readBook(month + 1));
      else if (month === chapters.length - 1 && gate.canEnd)
        lesson(
          make(area, 'p', 'afterword'),
          '책을 펼친 아이가 ‘[수평선]’에서 손을 멈췄어. 첫날 돛단배 옆에서 들렸던 물소리가 찰랑였어. “여기에도 네가 있네.”',
        );
      refresh();
      if (focus) story.querySelector('[aria-current]')?.scrollIntoView({ block: 'center' });
    } catch {
      if (!area.isConnected) return;
      label.textContent = '편지를 불러오지 못했어.';
      navigate('다시 열기', area, () => void readBook(month, focus));
    }
  }
  const allDone = '모든 별을 밝혔어!';
  function locked(target: '청소년편' | '성인편') {
    const area = scene('general');
    const gate = permissions();
    make(area, 'p', 'trip-caption', '비춤 어휘 ' + target);
    title(
      area,
      progress.general
        ? '청소년편 365일을 마치면 성인편이 열립니다'
        : target === '청소년편'
          ? '기본편 365일을 마치면 청소년편이 열립니다'
          : '기본편과 청소년편을 차례로 마치면 성인편이 열립니다',
    );
    make(area, 'p', 'subtext', '기본편 365일 → 청소년편 365일 → 성인편 365일 · 교양편 365일');
    if (progress.general) {
      make(area, 'strong', 'adult-lock', '청소년편  ' + teenStatus(log).completed + ' / 365일 완료');
      navigate('청소년편 열기', area, teen);
    } else {
      make(area, 'strong', 'adult-lock', '기본편  ' + gate.completed + ' / 365일 완료');
      const next = gate.next;
      if (next !== undefined)
        navigate('기본편 ' + (next + 1) + '일 차 탐험하기', area, () => void launch(next));
    }
    btn(area, 'chip', '탐험 지도', chart, '탐험 지도');
    refresh();
  }
  function teen() {
    if (!progress.general) return locked('청소년편');
    teenCourse(scene('teen'), log, previewing, actions.save, chart, general);
    refresh();
  }
  function general(culture = false) {
    if (!progress.adult) return locked('성인편');
    generalCourse(
      scene('general'),
      log,
      previewing,
      actions.save,
      chart,
      actions.allMeanings,
      permissions().full,
      culture,
    );
  }
  function chart() {
    const gate = permissions();
    if (!gate.canOpen(regions[region].start)) region = homeRegion();
    const area = scene('chart');
    const { completed: count, next } = gate;
    make(area, 'p', 'trip-caption', days.length + '일 탐험  ✦  ' + count + ' / ' + days.length);
    title(area, count === days.length ? allDone : regions[region].title);
    if (previewing) make(area, 'p', 'chart-note', '전체 수업 미리보기 · 진도에 저장되지 않아요');
    else if (gate.boundary) navigate('100일 차부터 이어가기', area, nextChapter);
    else if (!gate.full && next !== undefined) {
      const message =
        next === days.length - 1
          ? '마지막 문제를 맞히면 편지가 완성돼!'
          : next + 1 + '일 차 ' + days[next].count + '문제를 맞히면 ' + (next + 2) + '일 차가 열려!';
      make(area, 'p', 'chart-note', message);
    }
    if (welcome) {
      friendNote(area, log, openPlanet);
      welcome = undefined;
    }
    if (!actions.trial && !previewing) deskButton(area, log);
    const coursePath = make(area, 'div', 'choices');
    if (!actions.trial && lastIsland(log) >= 0)
      btn(coursePath, 'chip', '내 행성 꾸미기', () => openPlanet(), '✦ 내 행성 꾸미기');
    if (!actions.trial && !previewing && lastIsland(log)>=0) albumButton(coursePath);
    if (progress.general) {
      btn(
        coursePath,
        'chip',
        '청소년편 열기',
        teen,
        previewing ? '청소년편 미리보기' : '청소년편 ' + teenStatus(log).completed + ' / 365일',
      );
      if (progress.adult) {
        btn(
          coursePath,
          'chip',
          '성인편 열기',
          general,
          previewing ? '성인편 미리보기' : '성인편 ' + adultStatus(log).completed + ' / 365일',
        );
        btn(
          coursePath,
          'chip',
          '성인 교양편 열기',
          () => general(true),
          previewing
            ? '성인 교양편 미리보기'
            : '성인 교양편 ' + adultStatus(log, true).completed + ' / 365일',
        );
      } else make(coursePath, 'small', 'lead', '청소년편 완주 후 성인편이 열려요.');
    } else {
      btn(
        coursePath,
        'chip',
        '과정 순서와 청소년편 안내',
        teen,
        '기본편 → 청소년편 → 성인편·교양편  ·  각 365일',
      );
    }
    const month = monthFor(regions[region].start);
    const chapter = chapters[month];
    chapterBar(area, month, (m) => {
      region = chapters[m].region;
      chart();
    });
    const tabs = make(area, 'div', 'regions');
    for (let j = chapter.region; j < chapter.limit; j++) {
      const { start, end, title: name } = regions[j];
      const label = start + 1 + (end - start > 1 ? '~' + end : '') + '일';
      const locked = !gate.canOpen(start);
      const chip = btn(
        tabs,
        'region',
        label + ' · ' + (locked ? '잠김' : name),
        () => {
          region = j;
          chart();
        },
        label,
      );
      chip.disabled = locked;
      chip.setAttribute('aria-pressed', String(region === j));
      if (!locked && days.slice(start, end).every((_, k) => complete(start + k)))
        chip.classList.add('done');
    }
    const path = make(area, 'div', 'star-path');
    const { start, end } = regions[region];
    const nodes = days.slice(start, end).map((d, k) => {
      const i = start + k;
      const current = i === next;
      const locked = !gate.canOpen(i);
      const done = !locked && complete(i);
      const when = i + 1 + '일 차';
      const b = btn(
        path,
        'stop' + (current ? ' current' : '') + (done ? ' visited' : ''),
        when + ' ' + d.name + (locked ? ' · 잠김' : done ? ' 다시 탐험' : ''),
        () => travel(i, b),
      );
      b.disabled = locked && !(gate.boundary && i === freeDays);
      const orb = planet(b, i);
      if (locked) icon(orb, 'lock-keyhole');
      if (done) icon(orb, 'check');
      make(b, 'small', '', when);
      make(b, 'strong', '', d.name);
      if (!locked && log.steps[i] && !done)
        make(b, 'span', 'stepcount', log.steps[i] + ' / ' + d.count);
      return b;
    });
    const i = next !== undefined && next >= start && next < end ? next : start;
    const label =
      i +
      1 +
      '일 차 ' +
      (complete(i) ? '다시 탐험하기' : log.steps[i] ? '이어서 탐험하기' : '시작하기');
    const go = btn(area, 'launch', label, () => travel(i, nodes[i - start]), label);
    icon(go, 'chevron-right');
    const nav = make(area, 'div', 'letter-actions');
    const book = btn(nav, 'rewind', '이 장의 편지 모아 읽기', () => void readBook(month));
    icon(book, 'book-open');
    book.append('편지 모아 읽기');
    if (next !== undefined && i !== next)
      btn(
        nav,
        'rewind',
        '내 진도로 돌아가기',
        () => {
          region = days[next].region;
          chart();
        },
        '내 진도 · ' + (next + 1) + '일',
      );
    refresh();
  }
  function top(area: HTMLElement, index: number, step: number) {
    const line = make(area, 'div', 'trip-head');
    const label = actions.trial ? '통합 홈' : '탐험 지도';
    const back = btn(line, 'to-chart', label, actions.trial?.exit ?? chart);
    icon(back, 'chevron-left');
    back.append(label);
    const prefix = actions.trial ? '체험' : index + 1 + '일 차';
    make(line, 'strong', '', prefix + ' · ' + days[index].name);
    const stars = make(line, 'div', 'track');
    const total = actions.trial ? trialLength : days[index].count;
    stars.setAttribute('role', 'img');
    stars.setAttribute('aria-label', step + '개 완료, 모두 ' + total + '개');
    for (let n = 0; n < total; n++) make(stars, 'i', n < step ? 'lit' : '', '✦');
    return stars;
  }
  function openPlanet(index?: number, resume?: number) {
    const event = index !== undefined && !actions.trial && !previewing ? morning(log) : undefined;
    if (event && event.index === index) {
      welcome = undefined;
      const area = scene('dawn', index);
      make(area,'small','dawn-kicker','✦  행성 친구의 소식');
      title(area, event.previous ? '네 답장 덕분에 생긴 일이야!' : resume === undefined ? '밤새 무슨 일이 생겼을까?' : event.hook);
      const selected = morningView(area,log,event,didSend=>{
        actions.reply?.(didSend);
        if (didSend) actions.tone(3,true);
      });
      const next = resume ?? progress.next;
      if (next !== undefined && progress.canOpen(next))
        navigate((next+1)+'일 차 · '+(log.steps[next] ? '이어서 탐험하기' : '함께 탐험하기'),area,()=>void launch(next));
      else if (permissions().boundary) navigate('100일 차로',area,nextChapter);
      else navigate('탐험 지도 보기',area,chart);
      const nav = make(area,'div','dawn-nav');
      albumButton(nav);
      btn(nav,'chip','이 낱말로 꾸민 곳으로',()=>studio(selected()),'꾸민 곳으로');
      btn(nav,'chip','처음 화면으로',actions.home,'처음 화면으로');
      refresh();
      return;
    }
    studio(index);
  }
  function studio(index?: number) {
    const last = index !== undefined && unlocked(log, index) ? index : lastIsland(log);
    if (last < 0 || actions.trial) return chart();
    const area = scene('planet-studio', last);
    title(area, '낱말로 만든 나의 행성');
    if (index === undefined && welcome) {
      const card = friendNote(area, log, openPlanet);
      area.addEventListener('click', () => card?.remove(), { once: true });
      area.addEventListener('planet-update', () => card?.remove(), { capture: true, once: true });
    }
    welcome = undefined;
    planetPanel(area, last, progress.next);
    if(!previewing && !actions.trial) deliverFromHome(log);
    btn(area, 'rewind', '탐험 지도 보기', chart, '탐험 지도 보기');
    refresh();
  }
  function planetPanel(area: HTMLElement, index: number, next?: number) {
    decorate(area, log, index, () => { if (!previewing) actions.save(); }, () => actions.tone(3,true));
    if (!previewing && !actions.trial) {
      const links=make(area,'div','album-links');
      albumButton(links);
      if (finishedPlanet(log,99) && !finishedPlanet(log)) {
        const invite=make(links,'strong','','99일 차 ✦ 언제 가장 행복했어?');
        links.prepend(invite);
        const pick=btn(links,'chip favorite-open','가장 행복했던 순간 고르기',
          ()=>keepsake('choose'),'');
        function update() {
          const saved=!!log.favoriteV1;
          invite.textContent=saved?'100일 그림책에 담을 순간을 골랐어!':'99일 차 ✦ 언제 가장 행복했어?';
          pick.textContent=saved?'♥ 마지막 장 바꾸기':'♥ 가장 행복했던 순간 고르기';
          pick.setAttribute('aria-label',pick.textContent);
        }
        links.addEventListener('favorite',update);
        update();
        area.querySelector('.planet-wrap')?.before(links);
      }
      if (finishedPlanet(log)) {
        btn(links,'chip album-book','나의 100일 그림책',()=>keepsake('book'),'✦ 나의 100일 그림책');
        if (index===99) {
          btn(links,'chip family-read','부모님께 읽어 드리기',()=>keepsake('read'),'부모님께 읽어 드리기');
          const message=make(links,'strong','','우리가 만든 그림책이 완성됐어!');
          links.prepend(message);
          area.querySelector('.planet-wrap')?.before(links);
        }
      }
    }
    if (next !== undefined && next===index+1 && bridges[next+1] && !complete(next))
      make(area,'p','detective-next','다음 뜻 탐정 · '+bridges[next+1].teaser);
    const nav = make(area, 'div', 'planet-nav');
    btn(nav, 'chip', '오늘은 여기까지', actions.home, '오늘은 여기까지');
    if (next !== undefined && progress.canOpen(next))
      navigate(next+1+'일 차 · '+days[next].name, nav, () => void launch(next));
    else if (next===freeDays && permissions().boundary)
      navigate('100일 차로',nav,nextChapter);
    if (previewing) {
      make(area,'small','planet-link','미리보기에서는 행성이 저장되지 않아요.');
      return;
    }
    const home = area.closest<HTMLElement>('#malbit-home')!;
    const sync = make(area, 'div', 'planet-link');
    sync.setAttribute('role','status');
    btn(sync, 'rewind guest-link', '로그인하고 다른 기기에서 행성 이어서 꾸미기', () => {
      if (!home.classList.contains('guest-ready')) return;
      history.replaceState(history.state, '', '?planet=1');
      home.querySelector<HTMLButtonElement>('button.account')?.click();
    }, '지금은 이 기기에만 저장돼요 · 로그인하고 이어가기');
    make(sync,'span','synced','계정에 저장했어요 · 다른 기기에서도 같은 아이를 선택해 주세요.');
    make(sync,'span','sending','행성과 진도를 저장하고 있어요.');
    make(sync,'span','delayed','아직 이 기기에만 있어요. 연결되면 다시 저장할게요.');
    make(sync,'span','volatile','아직 저장하지 못했어요. 창을 닫지 말고 연결을 확인해 주세요.');
  }
  function keepsake(mode:BookMode='album') {
    if (previewing || actions.trial || document.querySelector('.wv-keepsake[open]')) return;
    if (finishedPlanet(log) && !log.editionV1) actions.save();
    const author=document.querySelector('#malbit-home .account[data-sync]:not([data-sync=""]) .account-name')?.textContent;
    openKeepsake(log,author||'나',mode,{save:()=>{
      actions.save();
      host.querySelector('.album-links')?.dispatchEvent(new Event('favorite'));
    }});
  }
  function albumButton(parent:HTMLElement) {
    return btn(parent,'chip album-open','추억 앨범',()=>keepsake(),'추억 앨범');
  }
  function finish(index: number, day: Day) {
    region = days[index === days.length - 1 ? index : (progress.next ?? index)].region;
    const personal = !!planets[index] && !actions.trial;
    const area = scene(personal ? 'camp planet-studio' : 'camp', index);
    top(area, index, days[index].count);
    if (!personal) icon(planet(area, index), 'check');
    title(area, progress.next === undefined ? allDone : days[index].name + ' 탐험 완료!');
    if (!previewing && !actions.trial) make(area, 'div', 'star-return-slot');
    if (personal) planetPanel(area, index, index+1);
    if (!actions.trial && !previewing && [3,10,30,60,100,180,365].includes(index+1))
      deskButton(area, log);
    const recapArea = personal ? make(area, 'details', 'planet-review') : area;
    if (personal) make(recapArea,'summary','','콩별이의 편지와 오늘 모은 별 보기');
    const memory = make(recapArea, 'div', 'memory');
    const seen = new Set<string>();
    for (const m of orderMissions(day, log.below)) {
      const id = m.word + m.stars[0].id;
      if (seen.has(id)) continue;
      seen.add(id);
      const word = make(memory, 'span', 'souvenir');
      illuminate(word, m);
    }
    const share = make(recapArea, 'div', 'tell');
    make(share, 'strong', '', monthFor(index) + 1 + '장 · 콩별이의 편지');
    lesson(make(share, 'p', 'camp-letter'), day.line);
    if (!previewing && !actions.trial) fragments(share, day, log, actions.save);
    if (day.id === days.length && permissions().canEnd)
      lesson(
        make(share, 'p', 'afterword'),
        '책을 펼친 아이가 ‘[수평선]’에서 손을 멈췄어. 첫날 돛단배 옆에서 들렸던 물소리가 찰랑였어. “여기에도 네가 있네.”',
      );
    make(share, 'strong', '', '이야기를 들려줘');
    lesson(make(share, 'p'), day.speak);
    if (!actions.trial) memoryGame(area, day, log, previewing ? undefined : actions.save);
    const earned = earnedFrom(log);
    const count = earned.stars.size;
    const target = nextMilestone(count);
    if (!previewing) {
      const recap = make(recapArea, 'div', 'growth-recap');
      lesson(make(recap, 'strong'), '✦ 모은 별의 [수/셈] ' + count + ' / ' + totalStars);
      const scale = make(recap, 'progress') as HTMLProgressElement;
      scale.max = totalStars;
      scale.value = count;
      scale.setAttribute('aria-label', '모은 별');
      make(
        recap,
        'small',
        '',
        target ? target + '개까지 ' + (target - count) + '개 남았어요' : '모든 별을 모았어요',
      );
    }
    if (!previewing && !actions.trial) inviteToContinue(area);
    const go = make(area, 'div', 'camp-actions');
    if (progress.general) navigate(previewing ? '청소년편 미리보기' : '청소년편', go, teen);
    if (progress.adult) navigate(previewing ? '성인편 미리보기' : '성인편', go, general);
    if (!personal && progress.canOpen(index + 1))
      navigate(index + 2 + '일 차로', go, () => void launch(index + 1));
    else if (!personal && index === freeDays - 1 && permissions().boundary)
      navigate('100일 차로', go, nextChapter);
    else if (index===days.length-1 && permissions().canEnd)
      navigate('마지막 편지 읽기', go, () => void readBook(chapters.length - 1, days.length));
    if (index + 1 < days.length)
      btn(
        go,
        'rewind',
        '편지 모아 읽기',
        () => void readBook(monthFor(index), index + 1),
        '편지 모아 읽기',
      );
    btn(go, 'rewind', '탐험 지도 보기', chart, '탐험 지도 보기');
    const s = day.missions[0].stars[0];
    const see = btn(go, 'rewind', s.char + ' 별에서 자유 탐험', () => actions.explore(s));
    icon(see, 'orbit');
    see.append('나의 우주로');
    refresh();
    actions.tone(4, true);
  }

  async function launch(index: number) {
    if (index >= freeDays && permissions().boundary) return nextChapter();
    if (!progress.canOpen(index)) return chart();
    region = days[index].region;
    const waiting = scene('loading', index);
    waiting.setAttribute('role', 'status');
    const label = make(waiting, 'p', '', days[index].name + '에 가는 중…');
    let day: Day;
    let illustrationFor: typeof import('./pictureHints').illustrationFor | undefined;
    try {
      // A missing art catalogue must never prevent a lesson from opening.
      const [loaded, catalogue] = await Promise.all([
        loadDay(index),
        index < freeDays ? import('./pictureHints').catch(() => undefined) : undefined,
      ]);
      day = loaded;
      illustrationFor = catalogue?.illustrationFor;
    } catch {
      if (!waiting.isConnected) return;
      label.textContent = '이야기를 불러오지 못했어. 인터넷 연결을 확인해 줘.';
      navigate('다시 열기', waiting, () => void launch(index));
      if (actions.trial) btn(waiting, 'rewind', '통합 홈', actions.trial.exit, '통합 홈');
      else btn(waiting, 'rewind', '탐험 지도로', chart, '탐험 지도로');
      refresh();
      return;
    }
    if (!waiting.isConnected) return;
    const ordered = orderMissions(day, below ?? log.below);
    const missions = actions.trial ? ordered.slice(0, trialLength) : ordered;
    const step = below !== undefined || complete(index) ? 0 : log.steps[index];

    function play(n: number, recalled = false) {
      if (n === missions.length) {
        finish(index, day);
        return;
      }
      const originalMission = missions[n];
      const detective = !actions.trial ? infer(index+1,originalMission) : undefined;
      const mission = detective?.mission ?? originalMission;
      const area = scene('encounter', index);
      area.dataset.studyDay = String(index + 1);
      if (!actions.trial) inviteOnShortcut(area);
      const track = top(area, index, n);
      const attempt = 'basic-' + index + '-' + day.missions.indexOf(originalMission);
      area.dataset.studySlot=String(n+1);
      area.dataset.journey=complete(index)?'review':!recalled && log.retry?.includes(attempt)?'retry':'open';
      const meaning = mission.sentence ? mission.clue : definitionFor(mission.target);
      if (!recalled && log.retry?.includes(attempt)) {
        area.classList.add('without-picture');
        recall(area, mission.word, meaning, () => play(n, true));
        refresh();
        return;
      }
      prepareAnswer(mission);
      const original = mission.view ? places[mission.view] : undefined;
      const art = illustrationFor?.(day.id, originalMission);
      const place = art
        ? {
            artwork: art[0],
            description: art[1],
            features: [],
            habitat: art[2] ?? original?.habitat ?? 'lake',
          }
        : original;
      const optional = !!place && (!!detective || (!!art && !original));
      const slot = place ? make(area, 'div', 'openview') : undefined;
      function showPicture(show: boolean) {
        area.classList.toggle('without-picture', !show);
        if (slot) slot.hidden = !show;
        landscape(host, show ? place : undefined, show ? slot : undefined);
      }
      showPicture(!!original && !detective);
      const action = make(area, 'div', 'story');
      const question = make(action, 'div', 'question');
      if (welcome && index === dayIndex) {
        if (morning(log)) friendNote(question, log, i => openPlanet(i,index));
        else lesson(make(question, 'small', 'planet-call'), welcome.speaker + ' “' + welcome.message + '”');
        welcome = undefined;
      } else if (!actions.trial && n === 0 && index < planets.length)
        make(question, 'small', 'planet-call', planetInvite(log,index));
      const puzzle = make(action, 'div', 'puzzle');
      const vista = make(puzzle, 'div', 'orb-scene');
      const pair = make(vista, 'div', 'pair');
      if (detective) {
        area.classList.add('detective');
        lesson(make(question,'small','detective-link'),detective.link);
        pair.setAttribute('aria-label',mission.word);
        for (const ch of mission.word) make(pair,'span','rune',ch);
      } else illuminate(pair, mission, mission.prompt);
      if (n === 0 && index >= 30)
        make(
          question,
          'small',
          'scene-chapter',
          monthFor(index) + 1 + '장 · ' + chapters[monthFor(index)].title,
        );
      const first = firstLesson[mission.target];
      if (n >= 4 && index >= 30 && first < index)
        make(question, 'small', 'scene-chapter', first + 1 + '일 차에 만난 낱말');
      if (!place && (mission.sentence || mission.scene.includes('□'))) sentenceGuide(question);
      lesson(make(question, 'p', 'phrase'), mission.scene);
      title(question, mission.ask);
      const choices = make(puzzle, 'div', 'decide');
      if (mission.choices.some((s) => s.replace(/\[[^\]]+\]/g, '글자').length > 6))
        choices.classList.add('long-answer');
      if (mission.prompt.length > 2) puzzle.classList.add('long-prompt');
      const help = make(action, 'div', 'help');
      function suggest(retry = false) {
        if (retry) {
          help.replaceChildren();
          help.classList.add('retry');
          lesson(make(help, 'b'), '[' + mission.target + '] · ' + meaning);
          btn(help, 'chip', '낱말 만들고 다시 풀기', () => play(n), '낱말 만들고 다시 풀기');
          help.scrollIntoView({ block: 'nearest' });
          feedback.textContent = help.textContent;
        } else {
          hint.remove();
          feedback.textContent = lesson(make(help, 'span', 'text-clue'), mission.clue).textContent;
          if (optional) help.scrollIntoView({ block: 'nearest' });
        }
      }
      const tracking = mission.sentence && !previewing && !actions.trial && log.steps[index] <= n;
      let used = false;
      function markHint() {
        if (!used) {
          used = true;
          const traced = actions.track?.(index+1,n+1,complete(index)?'reviewHint':'hint');
          if (tracking) noteAttempt(log, index, hintUsed);
          if (traced || tracking) actions.save();
        }
      }
      if (optional && slot) {
        help.classList.add('with-art');
        slot.id = 'picture-' + attempt;
        const toggle = btn(help, 'picture-toggle', '그림 힌트', () => {
          const open = !!slot.hidden;
          if (open) markHint();
          showPicture(open);
          const label = open ? '그림 접기' : '그림 힌트';
          caption.textContent = label;
          toggle.setAttribute('aria-label', label);
          toggle.setAttribute('aria-expanded', String(open));
          feedback.textContent = open ? place!.description : '그림을 접었어.';
          if (open) panel.scrollTop = 0;
        });
        toggle.setAttribute('aria-expanded', 'false');
        toggle.setAttribute('aria-controls', slot.id);
        icon(toggle, 'image');
        const caption = make(toggle, 'span', '', '그림 힌트');
      }
      const hint = btn(help, 'hint', '단서 보기', () => {
        markHint();
        suggest();
      });
      icon(hint, 'lightbulb');
      hint.append('단서 보기');
      for (const [j, option] of shuffled([...mission.choices.entries()])) {
        const pick = btn(choices, 'option', '', () => {
          if (!area.isConnected || !progress.canOpen(index)) return;
          actions.track?.(index+1,n+1,complete(index)
            ? (j===mission.answer?'reviewSolve':'reviewMiss') : (j===mission.answer?'solve':'miss'));
          if (tracking) {
            if (log.retry?.includes(attempt) || recalled) noteAttempt(log, index, missed);
            noteAttempt(log, index, j === mission.answer ? solved : missed);
          }
          markRetry(log, attempt, j !== mission.answer);
          if (j !== mission.answer) {
            if (index === 0 && n === 0 && !log.steps[0] && below !== undefined) log.below = below;
            if (!previewing) {
              actions.save();
              actions.guestAttempt?.(index);
            }
            suggest(true);
            pick.classList.add('tried');
            return;
          }
          // Replaying the opening along the other route can finish both
          // first questions. Never trade a previously earned star for one.
          if (index === 0 && n === 0 && below !== undefined) {
            if (log.steps[0] === 1 && log.below !== below) record(0, 2);
            if (!log.steps[0]) log.below = below;
          }
          // Sound may have been switched on since the question appeared.
          prepareAnswer(mission);
          record(index, n + 1);
          if (!previewing) actions.guestAttempt?.(index);
          const row = rowFor(mission.word, mission.stars[0].gloss);
          const gain = actions.collect(mission.stars, row);
          const rare = mission.stars.some((star) => star.id === '수나무');
          const firstRare = gain.added.some((star) => star.rank >= 8);
          actions.tone(mission.stars[0].rank, firstRare);
          track.children[n].classList.add('lit');
          track.setAttribute('aria-label', n + 1 + '개 완료, 모두 ' + missions.length + '개');
          const start = pick.querySelector('.sound')?.getBoundingClientRect();
          // Seeing the scene after committing an answer is free reinforcement.
          if (optional && slot?.hidden) showPicture(true);
          action.before(vista);
          pair.replaceChildren();
          const item = skyWord(mission.target);
          const peek = (at: number, anchor: HTMLElement) => {
            const root = item.roots[at];
            showSky(
              anchor,
              item.word[at],
              root,
              constellationWords(root, item, earnedFrom(log).learned),
            );
            if (!actions.trial && !previewing && rememberRoot(log, root)) actions.save();
          };
          illuminate(pair, mission, mission.word, peek);
          area.classList.add('found');
          action.replaceChildren();
          const ribbon = make(action, 'div', 'trip-caption reading');
          icon(ribbon, 'sparkles');
          if (rare) make(ribbon, 'span', '', '나무 별 ·');
          if (detective) lesson(make(action,'small','detective-link'),detective.solved);
          make(action, 'small', 'sky-invite', '궁금한 글자를 톡! 한자 별자리가 열려.');
          const example = title(action, mission.discovery);
          invite(action, day, originalMission, log, previewing || actions.trial ? undefined : actions.save);
          const countScene = (index === 0 && n < 3) || mission.view === 'count';
          const gained = gain.added.length > 0 && !previewing;
          if (gained || countScene) {
            const badge = make(action, 'div', 'earned-now');
            if (gained) {
              const newStars = make(badge, 'div', 'new-stars');
              newStars.setAttribute('role', 'status');
              make(newStars, 'strong', '', '✦ 새 별 +' + gain.added.length);
              for (const star of gain.added) lesson(make(newStars, 'span'), readAloud(star));
              const goal = nextMilestone(gain.count - gain.added.length);
              if (goal && gain.count >= goal) {
                badge.classList.add('milestone');
                make(newStars, 'strong', '', '목표 달성!');
              }
            }
            starCount(badge, gain.count);
          }
          const paths = make(action, 'div', 'after-answer');
          const tail = row ?? (rare && progress.general ? rowFor('수목', '나무') : undefined);
          if (
            tail &&
            !actions.trial &&
            (progress.general || branchPages(tail, undefined, earnedFrom(log).rows).length)
          )
            btn(
              paths,
              'branch-off',
              '꼬리 낱말 더 보기',
              () => actions.follow(tail),
              row ? '꼬리 낱말' : '나무 별 잇기',
            );
          const last = n === missions.length - 1;
          const onward = last ? actions.trial?.next : undefined;
          if (onward)
            btn(paths, 'branch-off', '비춤 어휘 다시 하기', () => location.reload(), '다시 하기');
          const next = navigate(
            onward ? '비춤 픽쳐북에서 써 보기' : last ? (planets[index] ? '별 모아 행성 꾸미기' : '오늘의 별 모으기') : '다음 별로',
            make(paths, 'div', 'reading-slot'),
            onward ?? (() => play(n + 1)),
          );
          if (onward && actions.trial?.carry) inviteToContinue(action, actions.trial.carry);
          answerReading(mission, ribbon, pair, example, next, peek);
          refresh();
          panel.scrollTop = 0;
          if (moving()) {
            const filled = pair.children[mission.prompt.indexOf('?')];
            if (start && filled) {
              const end = filled.getBoundingClientRect();
              const dx = start.left + start.width / 2 - end.left - end.width / 2;
              const dy = start.top + start.height / 2 - end.top - end.height / 2;
              filled.animate(
                [
                  { translate: dx + 'px ' + dy + 'px', scale: 0.65 },
                  { translate: '0 0', scale: 1 },
                ],
                { duration: 390, easing: 'cubic-bezier(.18,.75,.25,1)' },
              );
            }
            collectLight(vista, track.children[n], firstRare);
          }
        });
        const sound = soundChoice(option);
        if (sound) {
          pick.classList.add('sound-choice');
          const char = make(pick, 'span', 'sound', sound.sense.char);
          const gloss = make(pick, 'span', 'gloss');
          liveInk(pick, () => {
            const current = soundChoice(option)!;
            tint(char, current.sense.rank, current.sense.char + current.sense.root);
            gloss.textContent = '(' + current.gloss + ')';
            pick.setAttribute('aria-label', current.sense.char + ', ' + current.gloss);
          });
        } else {
          lesson(make(pick, 'span'), option);
          pick.setAttribute('aria-label', pick.textContent!);
        }
      }
      confirmAnswer(choices, action);
      if (!previewing && actions.guestAttempt) measurementControl(area);
      if (optional || detective || area.querySelector('.wish-reminder')) {
        // Keep the full-size reading prompt on small screens. Only scroll when
        // the guest reminder or extra clue has pushed confirmation out of view.
        choices.addEventListener('click', () => {
          action.querySelector('.answer-confirm:enabled')?.scrollIntoView({
            block: 'nearest',
            behavior: moving() ? 'smooth' : 'instant',
          });
        });
      }
      refresh();
    }
    const begin=()=>{
      if(!progress.canOpen(index)) return chart();
      play(step);
      if(index>=100 && !previewing && !actions.trial) deliverFromHome(log,index);
    };
    // The bonus has its own events. Do not mark a regular question opened, pay
    // rewards or change the six original steps until the child enters the lesson.
    if(!previewing && !actions.trial && actions.storeTransfer && host.closest('.signed-in')
      && !document.hidden && !complete(index)) {
      const question=await weeklyQuestion(log).catch(()=>undefined);
      if(!waiting.isConnected) return;
      if(question&&!document.hidden&&!host.querySelector('dialog.family[open]')) {
        presentTransfer(scene('week-bonus',index),log,question,actions.storeTransfer,begin);
        refresh();
        return;
      }
    }
    begin();
  }
  if (openGeneral === 'teen') teen();
  else if (openGeneral) general(openGeneral === 'culture');
  else if (entry?.planet) openPlanet(day);
  else if (entry?.book) void readBook(entry.month);
  else if (day === undefined) chart();
  else void launch(day);
}

// The counter is an example, not a discovery. Let the child look closer
// without awarding 數, changing the lesson progress or delaying the next word.
function starCount(parent: HTMLElement, count: number) {
  const numbers = ['하나', '둘', '셋', '넷', '다섯'];
  const small = count > 0 && count <= numbers.length;
  const tally = small ? numbers.slice(0, count).join(', ') + '!' : '별이 ' + count + '개야!';
  const prompt = '모은 별의 수 ' + count + '개, 뜻 보기';
  const toggle = btn(parent, 'star-count', prompt, () => {
    const show = toggle.getAttribute('aria-pressed') !== 'true';
    toggle.setAttribute('aria-pressed', String(show));
    lesson(label, show ? '셈 [수/셈]' : '모은 별의 [수/셈]');
    value.textContent = show ? tally : count + '개';
    toggle.setAttribute(
      'aria-label',
      show ? label.textContent + ', ' + tally + ' 다시 접기' : prompt,
    );
  });
  toggle.setAttribute('aria-pressed', 'false');
  const label = lesson(make(toggle, 'span'), '모은 별의 [수/셈]');
  if (small) {
    const stars = make(toggle, 'span', 'count-stars');
    stars.setAttribute('aria-hidden', 'true');
    for (let i = 0; i < count; i++)
      make(stars, 'span', '', '★').style.animationDelay = i * 160 + 'ms';
  }
  const value = make(toggle, 'b', '', count + '개');
  icon(toggle, 'hand');
}

function illuminate(
  parent: HTMLElement,
  m: Mission,
  text = m.word,
  peek?: (at: number, anchor: HTMLElement) => void,
) {
  const stars = [...text].map((ch, i) => {
    if (!peek) return make(parent, 'span', ch === '?' ? 'rune gap' : 'rune', ch);
    const b = btn(parent, 'rune', ch + ' 한자 별자리', () => peek(i, b), ch);
    return b;
  });
  parent.setAttribute('role', peek ? 'group' : 'img');
  parent.setAttribute('aria-label', [...text].map((ch) => (ch === '?' ? '빈칸' : ch)).join(' '));
  liveInk(parent, () => {
    const tones = reading(m.target);
    stars.forEach((star, i) => {
      if (text[i] !== '?') tint(star, tones[i], wordKey(tones, i));
    });
  });
}

// The point of light that leaves the joined word lands in the child's own constellation.
function collectLight(vista: HTMLElement, target: Element, rare: boolean) {
  const rect = vista.getBoundingClientRect(),
    end = target.getBoundingClientRect();
  const dx = end.left + end.width / 2 - rect.left - rect.width / 2;
  const dy = end.top + end.height / 2 - rect.top - rect.height / 2;
  const light = make(vista, 'i', 'wisp', '✦');
  light.setAttribute('aria-hidden', 'true');
  light.style.setProperty('--dx', dx + 'px');
  light.style.setProperty('--dy', dy + 'px');
  if (rare) {
    for (let j = 0; j < 22; j++) {
      const angle = (j * Math.PI) / 11;
      const distance = (0.2 + 0.24 * Math.random()) * Math.min(700, rect.width);
      const spark = make(vista, 'i', 'shard', '✦');
      spark.setAttribute('aria-hidden', 'true');
      spark.style.setProperty('--dx', distance * Math.cos(angle) + 'px');
      spark.style.setProperty('--dy', distance * 0.55 * Math.sin(angle) + 'px');
    }
  }
}
