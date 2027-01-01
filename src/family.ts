import { setHunterReader } from './hunterDesk';
import { BICHUM_HOME } from './lib/cutover';
import { setSpaceCloud } from './spaceCloud';
import { parentPost, setParentPost, type ParentPost } from './parentLetter';
import { clearSample, linkedStudy, pendingStudy, sameStudy, type PendingStudy } from './guestLink';
import { report } from './report';
import { showRetention } from './retentionView';
import { koreaDay } from './studyVisits';
import { fullAccess, guestNeedsLogin, type Access } from './access';
import { art } from './sky';
import { icon, btn, make } from './ui';
import { refresh } from './icons';
import { days } from './expedition';
import {
  guestBook,
  guestToMerge,
  saveGuest,
  cleanName,
  validName,
  journal,
  mergeGuest,
  completed,
  combine,
  type Journal,
  type Child,
  type Family,
} from './journal';
import { incomingGame, gameForReader } from './starGame';
import { rewardWord } from './rewardWord';
import { starReward } from './starReward';
import type { Coins } from './coins';
import { Outbox, type SyncState } from './sync';
import './family.css';

type Service = typeof import('./picbook');
const total = days.reduce((n, d) => n + d.count, 0);
const statusText = {
  saving: '저장 중',
  saved: '저장 완료',
  waiting: '다시 저장 필요',
  memory: '연결 필요',
};
const planets = [
  '파란 바다',
  '살구빛 노을',
  '초록 숲',
  '자수정',
  '장밋빛 구름',
  '은빛 달',
  '검은 별',
];
function message(error: unknown) {
  const key = (error as { code?: string })?.code ?? (error as Error)?.message;
  if (key === 'input')
    return '비춤 통합 아이디는 영문 소문자와 숫자로 4~16자예요. 비밀번호도 입력해 주세요.';
  if (key === 'progress') return '우주 기록이 바뀌었어요. 새로고침한 뒤 다시 확인해 주세요.';
  if (key === 'duplicate') return '같은 별명이 있어요. 다른 별명을 골라 주세요.';
  if (key === 'missing')
    return '통합 회원 정보를 찾지 못했어요. 비춤 픽쳐북에서 한 번 로그인한 뒤 다시 시도해 주세요.';
  if (key === 'auth/too-many-requests') return '잠시 뒤에 다시 시도해 주세요.';
  if (key?.startsWith('auth/') && key !== 'auth/network-request-failed')
    return '비춤 통합 아이디와 비밀번호를 확인해 주세요.';
  if (key === 'permission-denied')
    return '계정의 저장 권한을 확인할 수 없어요. 비춤 픽쳐북에 다시 로그인해 주세요.';
  return '연결이 끊겼어요. 인터넷 연결을 확인하고 다시 시도해 주세요.';
}

export function setupFamily(
  root: HTMLElement,
  select: (book: Journal, access: Access, preview?: boolean) => void,
  school = false,
  locked = false,
  syncPlanet?: (book: Journal) => void,
) {
  const trigger = root.querySelector<HTMLButtonElement>('.account')!;
  const dialog = make(root, 'dialog', 'family') as HTMLDialogElement;
  dialog.setAttribute('aria-labelledby', 'family-title');
  dialog.addEventListener('keydown', (e) => e.stopPropagation());
  let svc: Service,
    uid: string | null = null,
    data: (Family & { access: Access; room?: { childId: string; until: number } }) | undefined,
    current: Child | undefined,
    queue: Outbox | undefined;
  // Only a lesson in the foreground counts. The family dialog, map, preview
  // and login screens must never make a child look active.
  let study: ReturnType<Service['studyPulse']> | undefined;
  let game = school ? undefined : incomingGame();
  let reward: ReturnType<typeof starReward> | undefined;
  let stopDaily: (() => void) | undefined;
  const dockReward = (justCredited = false) => {
    if (!reward) return;
    const slot = root.querySelector<HTMLElement>('.camp .star-return-slot');
    if (slot) reward.dock(slot, justCredited);
  };
  const drawer = root.querySelector<HTMLElement>('.drawer');
  const exercises = '.encounter, .teen-options, .general-options';
  const studying = () => !dialog.open && !!drawer?.querySelector(exercises);
  let appDay = 0;
  function visit() {
    if (document.hidden || dialog.open || locked || previewing || !uid || !current) return;
    const day = koreaDay();
    if (appDay === day) return;
    appDay = day;
    root.dispatchEvent(new Event('app-visit'));
  }
  root.addEventListener('click', visit, true);
  root.addEventListener('keydown', visit, true);
  if (drawer) {
    let opening = false;
    function attend() {
      if (document.hidden || !studying() || previewing || !current) return;
      visit();
      study?.touch(Number(drawer?.querySelector<HTMLElement>('.encounter')?.dataset.studyDay) || 0);
      root.dispatchEvent(new CustomEvent('lesson-visit', { detail: opening }));
      opening = false;
    }
    document.addEventListener('visibilitychange', attend);
    let lesson: Element | null = null;
    new MutationObserver(() => {
      dockReward();
      const next = drawer.querySelector(exercises);
      if (lesson === next) return;
      if (!next) opening = false;
      else if (!lesson) opening = true;
      lesson = next;
      if (next && studying()) { attend(); }
      else if (!drawer.querySelector('.expedition.loading')) study?.stop();
    }).observe(drawer, { childList: true, subtree: true });
    const activity = () => {
      if (studying()) { attend(); }
    };
    drawer.addEventListener('click', activity, true);
    drawer.addEventListener('keydown', activity, true);
    new MutationObserver(() => {
      if (dialog.open) study?.stop();
    }).observe(dialog, { attributes: true, attributeFilter: ['open'] });
  }
  function bindPost(child?:Child) {
    const parent=uid;
    if(!parent || !child || previewing) return setParentPost();
    const reset=!!child.book.afterReset;
    const active=()=>parentPost===post && parent===uid && current?.id===child.id &&
      !!current.book.afterReset===reset && !previewing;
    const post:ParentPost={
      sent:!!child.parentLetter,letter:child.parentLetter,
      async send(letter) {
        if(!active()) throw Error('session');
        await queue?.flush();
        const result=await svc.changeParentLetter(parent,child.id,reset,active,{send:letter});
        if(!active()) throw Error('session');
        post.sent=true;
        if(result==='sent') post.letter=letter;
        else post.letter=(await svc.readerChild(parent,child.id))?.parentLetter;
        return result;
      },
      async acknowledge(at) {
        await svc.changeParentLetter(parent,child.id,reset,active,{open:at});
      }
    };
    setParentPost(post);
  }
  function receivePost(child:Child) {
    if (!child.parentLetter || !parentPost || current?.id!==child.id ||
        !!current.book.afterReset!==!!child.book.afterReset) return;
    parentPost.sent=true;
    parentPost.letter=child.parentLetter;
    if(!child.parentLetter.opened) window.dispatchEvent(new Event('bichum:parent-post'));
  }
  function changeReader(child?: Child) {
    appDay = 0;
    reward?.clear();
    reward = undefined;
    if (child || current || previewing) game = gameForReader(game, uid, child?.id);
    stopDaily?.();
    stopDaily = undefined;
    if (uid && child && !previewing) {
      stopDaily = svc.watchDailyStars(uid, child.id, have => {
        if (current?.id === child.id) current.balance = have;
      });
    }
    study?.dispose();
    study = uid && child ? svc.studyPulse(uid, child.id) : undefined;
    current = child;
    bindPost(child);
    const parent=uid;
    setHunterReader(parent && child ? {
      name: child.name,
      read: async (attempt) => {
        if (uid!==parent || current?.id!==child.id || previewing) throw Error('session');
        await queue?.flush();
        if (uid!==parent || current?.id!==child.id || previewing) throw Error('session');
        return svc.hunter(parent,child.id,attempt);
      },
    } : undefined);
    setSpaceCloud(parent && child && !previewing ? {
      id: parent + ':' + child.id,
      get name() { return child.name; },
      rides: () => svc.openRideDesk(parent, child.id, () => uid === parent && current?.id === child.id && !previewing),
      exchange: async expected => {
        const active = () => uid === parent && current?.id === child.id && !previewing;
        const result = await svc.exchangeGold(parent, child.id, active, expected);
        if (active() && current) current.balance = result.balance;
        return result;
      },
      challenge: async command => {
        const active = () => uid === parent && current?.id === child.id && !previewing;
        const { withSettlement } = await import('./voyage/settlement');
        const result = await withSettlement(parent + ':' + child.id,
          cmd => svc.arcadeWallet(parent, child.id, active, cmd), command);
        if (active() && current) current.balance = result.balance;
        return result;
      },
      sync: async (merge) => {
        if (uid!==parent || current?.id!==child.id || previewing) throw Error('session');
        await svc.spaceBook(parent, child.id, merge);
      },
    } : undefined);
  }
  let previewing = false;
  const query = new URLSearchParams(location.search);
  // Integrated login comes back to ?start=1. Keep only the intended screen
  // for this tab, never a profile, a credential or a redirect URL.
  const reportRoute = 'wordverse:report-route';
  if (!school && query.get('start') === '1') {
    try {
      const [screen, expires] = (sessionStorage.getItem(reportRoute) ?? '').split('/');
      sessionStorage.removeItem(reportRoute);
      if (['parents', 'review', 'retention'].includes(screen) && Number(expires) > Date.now()) {
        query.delete('start');
        query.set(screen, '1');
        history.replaceState(history.state, '', '?' + query.toString());
      }
    } catch { /* The account menu also links to both reports. */ }
  }
  const reviewLink = !school && query.get('review') === '1';
  let requestedStats = !school && (reviewLink || query.get('retention') === '1');
  let requestedParents = !school && !requestedStats && query.get('parents') === '1';
  const mergeFrom = !school && new URLSearchParams(location.search).get('merge');
  const returnHome = () =>
    location.replace(mergeFrom === 'bookshelf' ? '/picbook/bookshelf' : BICHUM_HOME);
  let deferImport = false;
  function defer(value: boolean) {
    deferImport = value;
    try {
      if (value) sessionStorage.setItem('malbit:defer:' + uid, '1');
      else sessionStorage.removeItem('malbit:defer:' + uid);
    } catch {
      /* Remember the choice for this page only. */
    }
  }
  let savingImport = false;
  function lock(value: boolean) {
    locked = value;
    root.classList.toggle('guest-locked', value);
    root.querySelector<HTMLElement>('.wvworld')!.inert = value;
  }
  lock(locked);
  dialog.addEventListener('cancel', (e) => {
    if (locked || savingImport) e.preventDefault();
  });
  let status: SyncState = 'saved',
    version = 0,
    ready = false,
    loading = false;
  const hasUnsaved = () => status === 'waiting' || status === 'memory';
  function showTitle() {
    root.classList.toggle('signed-in', Boolean(uid));
    root.classList.toggle('guest-ready', ready && !uid && !school && !locked);
    trigger.replaceChildren();
    const label = current
      ? current.name
      : previewing
        ? '전체 미리보기'
        : uid
          ? '우주 선택'
          : '통합 로그인';
    const full = current
      ? current.name + '의 우주 · ' + statusText[status] + ' · 아이 변경'
      : label;
    trigger.title = full;
    trigger.setAttribute('aria-label', full);
    trigger.dataset.sync = current ? status : '';
    if (current) planet(trigger, current.planet);
    else icon(trigger, 'circle-user-round');
    make(trigger, 'span', 'account-name', label);
    if (current) make(trigger, 'i', 'sync-light');
    refresh();
  }
  function planet(el: HTMLElement, n: number) {
    const img = make(el, 'img', 'portrait') as HTMLImageElement;
    img.alt = '';
    img.src = art[n];
  }
  function frame(kicker: string, title: string) {
    dialog.replaceChildren();
    const x = locked
      ? undefined
      : btn(dialog, 'close-family only', '닫기', () => {
          if (!savingImport) dialog.close();
        });
    if (x) icon(x, 'x');
    make(dialog, 'small', 'family-kicker', kicker);
    make(dialog, 'h2', '', title).id = 'family-title';
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
    const target = x ?? dialog.querySelector<HTMLElement>('h2')!;
    if (!x) target.tabIndex = -1;
    target.focus({ preventScroll: true });
    refresh();
  }
  function action(parent: HTMLElement, cls: string, label: string, act: () => void) {
    return btn(parent, cls, label, act, label);
  }
  function entry(
    form: HTMLElement,
    label: string,
    kind: string,
    auto: string,
    placeholder: string,
  ) {
    const block = make(form, 'label', 'entry', label);
    const input = make(block, 'input') as HTMLInputElement;
    input.type = kind;
    input.required = true;
    input.setAttribute('autocomplete', auto);
    input.autocapitalize = 'off';
    input.spellcheck = false;
    input.placeholder = placeholder;
    return input;
  }
  function submit(form: HTMLFormElement, label: string, onSubmit: () => Promise<void>) {
    const alert = make(form, 'p', 'family-alert');
    alert.setAttribute('role', 'alert');
    const send = make(form, 'button', 'primary-family', label) as HTMLButtonElement;
    send.type = 'submit';
    form.onsubmit = async (e) => {
      e.preventDefault();
      if (send.disabled) return;
      send.disabled = true;
      send.textContent = '잠시만요…';
      alert.textContent = '';
      try {
        await onSubmit();
      } catch (error) {
        alert.textContent = message(error);
      } finally {
        send.disabled = false;
        send.textContent = label;
      }
    };
    return alert;
  }
  function signIn() {
    frame(requestedParents ? '학부모 리포트' : requestedStats ? '마스터 통계' : '부모님과 함께',
      locked ? '로그인하고 이어 가요' : '비춤 통합 로그인');
    const pending = pendingStudy();
    make(
      dialog,
      'p',
      'family-copy',
      requestedParents ? '아이가 공부할 때 사용한 비춤 통합 계정으로 로그인해 주세요. 로그인한 가족의 기록만 볼 수 있어요.'
      : requestedStats ? '통계를 확인하려면 마스터 계정으로 로그인해 주세요.'
      : locked
        ? '이 기기에서 100일 차 이상 탐험했어요. 탐험을 계속하거나 별과 기록을 보려면 로그인해 주세요. 기기 기록은 그대로 있어요.'
        : pending
          ? '지금까지 푼 ' +
            completed(pending.book) +
            '문제와 모은 별을 내 우주에 담아 볼까? 로그인하거나 회원가입하면 다른 기기에서도 이어 갈 수 있어.'
          : '로그인하거나 회원가입하고 나만의 우주에서 이어 가자! 비춤 어휘와 픽쳐북은 같은 아이디로 이용해요.',
    );
    const form = make(dialog, 'form', 'family-form') as HTMLFormElement;
    const id = entry(form, '비춤 통합 아이디', 'text', 'username', '영문 소문자·숫자 4~16자');
    const password = entry(form, '비밀번호', 'password', 'current-password', '통합 비밀번호');
    const save = make(form, 'label', 'remember-login');
    const rememberId = make(save, 'input', '') as HTMLInputElement;
    rememberId.type = 'checkbox';
    save.append('이 기기에 아이디 기억하기');
    submit(form, '로그인', async () => {
      const raw = id.value.trim().toLowerCase();
      const keep = rememberId.checked;
      await svc.login(raw, password.value);
      try {
        const key = 'bichum:remember-login:v1';
        if (keep) localStorage.setItem(key, raw);
        else if (localStorage.getItem(key) === raw) localStorage.removeItem(key);
      } catch { /* Private browsing may block storage. */ }
      password.value = '';
    });
    const google = make(dialog, 'a', 'family-google', 'Google로 로그인') as HTMLAnchorElement;
    google.setAttribute('aria-disabled', 'true');
    void svc.canUseGoogle().then(ready => {
      if (ready) {
        google.href = '/picbook/login?universe=1&google=1';
        google.removeAttribute('aria-disabled');
      } else {
        google.textContent = 'Google 로그인 준비 중';
      }
    });
    const links = make(dialog, 'div', 'family-auth-links');
    const recover = make(links, 'a', 'family-link', '아이디 찾기') as HTMLAnchorElement;
    recover.href = '/picbook/login?universe=1&find=1';
    const signup = make(links, 'a', 'family-link', '회원가입하고 이어 가기') as HTMLAnchorElement;
    signup.href = '/picbook/signup?universe=1';
    if (requestedParents || requestedStats) {
      const screen = requestedParents ? 'parents' : reviewLink ? 'review' : 'retention';
      for (const link of [google, recover, signup]) link.addEventListener('click', () => {
        if (!link.href) return;
        try {
          sessionStorage.setItem(reportRoute, screen + '/' + (Date.now() + 10 * 60000));
        } catch { /* The account menu stays available. */ }
      });
    }
    if (locked) {
      action(dialog, 'quiet-family', '통합 홈으로', () => location.assign(BICHUM_HOME));
      return;
    }
    action(dialog, 'quiet-family', '통합 홈으로', () => location.assign(BICHUM_HOME));
    action(dialog, 'quiet-family', '학교 코드 등록', () => location.assign('/picbook/school/'));
    action(dialog, 'quiet-family', '로그인 없이 계속하기', () => dialog.close());
    make(
      dialog,
      'p',
      'family-foot',
      '비회원 기록은 이 브라우저에만 남아요. 아이의 우주를 확인한 뒤 연결해 주세요.',
    );
  }
  function remember(id?: string) {
    try {
      const key = 'malbit:child:' + uid;
      const old = sessionStorage.getItem(key);
      if (old) sessionStorage.removeItem(key + ':' + old);
      if (id) {
        sessionStorage.setItem(key, id);
        if (current?.id === id) sessionStorage.setItem(key + ':' + id, current.name);
      } else sessionStorage.removeItem(key);
    } catch {
      /* Ask again on next visit. */
    }
  }
  // An adult can inspect the course without choosing a child or recording
  // answers in the child's journal, including on the first login.
  function preview() {
    if (!data || !fullAccess(data.access)) return;
    lock(false);
    previewing = true;
    changeReader();
    remember('preview');
    dialog.close();
    select(journal(), data.access, true);
    showTitle();
  }
  function enter(child: Child) {
    if (!data || !uid) return;
    const device = !deferImport && pendingStudy();
    if (device) return offerImport(child, device);
    enterProfile(child);
  }
  function enterProfile(child: Child) {
    if (!data) return;
    lock(false);
    previewing = false;
    changeReader(child);
    remember(child.id);
    if (mergeFrom) return returnHome();
    dialog.close();
    select(journal(child.book), data.access);
    showTitle();
    visit();
  }
  function offerDeviceInstead(pending: PendingStudy, redisplay: () => void) {
    if (pending.source !== 'sample') return;
    const original = guestToMerge();
    if (!original) return;
    action(
      dialog,
      'quiet-family',
      '체험 대신 이 기기의 기록 보기 · ' + completed(original) + '문제',
      () => {
        if (savingImport) return;
        clearSample();
        redisplay();
      },
    );
  }
  function finishImport(child: Child, pending: PendingStudy) {
    linkedStudy(pending);
    deferImport = true;
    if (!school && !mergeFrom) {
      const request = new URLSearchParams(location.search);
      const sky = request.has('planet') || request.has('universe');
      history.replaceState(history.state, '', request.has('album') ? '?album=1' : sky ? '?universe=1' : '?start=1');
    }
    enterProfile(child);
    if (mergeFrom) return;
    root.querySelector('.linked-notice')?.remove();
    const notice = make(root, 'div', 'linked-notice', child.name + '의 우주에 기록을 담았어!');
    notice.setAttribute('role', 'status');
    window.setTimeout(() => notice.remove(), 3600);
  }
  function offerImport(child: Child, pending: PendingStudy) {
    const { book: device, source } = pending;
    if (!uid || !data) return;
    const epoch = version,
      parent = uid;
    const merged = mergeGuest(child.book, device);
    frame(
      source === 'sample' ? '별빛 호수에서 푼 두 문제' : '이 기기에서 모은 별',
      '기록을 합칠까요?',
    );
    make(
      dialog,
      'p',
      'family-copy',
      child.name +
        '의 우주에 합칠 기록이 맞는지 확인해 주세요. 다른 사람의 기록이라면 나중에 해도 돼요.',
    );
    const summary = make(dialog, 'div', 'merge-summary');
    for (const [label, book] of [
      [source === 'sample' ? '이번 체험' : '이 기기', device],
      [child.name + '의 우주', child.book],
      ['합친 후', merged],
    ] as const) {
      const row = make(summary, 'div');
      make(row, 'b', '', label);
      make(
        row,
        'span',
        '',
        '푼 문제 ' + completed(book) + '개 · 별 ' + book.stars.found.length + '개' +
          (book.week.planetV1 ? ' · 추억 앨범 ' + Object.keys(book.week.planetV1).length + '일' : ''),
      );
    }
    make(
      dialog,
      'p',
      'family-foot',
      source === 'sample'
        ? '이번 체험만 연결해요. 기기에 있던 다른 기록은 그대로예요.'
        : '같은 문제와 별은 한 번만 세요. 같은 날을 두 번 꾸몄다면 나중에 고른 그림을 남겨요. 원래 기록은 이 기기에 남아요.',
    );
    const alert = make(dialog, 'p', 'family-alert');
    alert.setAttribute('role', 'alert');
    const save = action(dialog, 'primary-family', '기록 합치기', async () => {
      if (savingImport || epoch !== version) return;
      if (!sameStudy(pending)) {
        alert.textContent = '기기 기록이 바뀌었어요. 새로고침 후 다시 확인해 주세요.';
        return;
      }
      savingImport = true;
      const buttons = dialog.querySelectorAll('button');
      buttons.forEach((b) => (b.disabled = true));
      save.textContent = '합치는 중…';
      try {
        const saved = await svc.update(parent, child.id, {
          device,
          reset: !!child.book.afterReset,
        });
        if (epoch !== version || !data) return;
        child.book = combine(child.book, saved.book);
        finishImport(child, pending);
      } catch (error) {
        if (epoch === version) alert.textContent = message(error);
      } finally {
        savingImport = false;
        buttons.forEach((b) => (b.disabled = false));
        save.textContent = '기록 합치기';
      }
    });
    action(dialog, 'quiet-family', '나중에 할게요', () => {
      defer(true);
      enterProfile(child);
    });
    offerDeviceInstead(pending, () => enter(child));
    if (!school) action(dialog, 'quiet-family', '다른 우주 선택', choose);
  }
  function controls() {
    const bar = make(dialog, 'div', 'family-bar');
    action(bar, 'quiet-family', '내 아이디 · Google 연결', () => location.assign('/picbook/mypage'));
    action(bar, 'quiet-family', '이용권 안내 · 쿠폰 등록', () => location.assign('/picbook/passes/'));
    action(bar, 'quiet-family', '학교 코드 등록', () => location.assign('/picbook/school/'));
    action(bar, 'quiet-family', '통합 홈', () => location.assign(BICHUM_HOME));
    if (data?.access === 'master')
      action(bar, 'quiet-family', '회원 관리', () => location.assign('/picbook/members/'));
    action(bar, 'quiet-family', '통합 로그아웃', async () => {
      try {
        await svc.logout();
      } catch (e) {
        make(dialog, 'p', 'family-alert', message(e));
      }
    });
    make(dialog, 'p', 'family-foot', '이 브라우저의 비춤 픽쳐북에서도 로그아웃돼요.');
  }
  function showStatus() {
    const area = dialog.querySelector<HTMLElement>('.sync-note');
    if (!area) return;
    area.replaceChildren();
    if (hasUnsaved()) {
      make(
        area,
        'span',
        '',
        status === 'memory'
          ? '아직 저장하지 못했어요. 이 창을 닫지 말고 다시 시도해 주세요.'
          : '아직 이 기기에만 기록이 있어요. 연결되면 다시 저장해요.',
      );
      action(area, 'quiet-family', '다시 저장', () => void queue?.flush());
    } else if (current) area.textContent = current.name + '의 우주 · ' + statusText[status];
  }
  // The coin is confirmed only after the account has saved the finished lesson.
  function paid(id: string, { added, have }: Coins, key: string | undefined, log: Journal['week']) {
    const reader = data?.children.find((child) => child.id === id);
    if (reader) reader.balance = have;
    if (!added || current?.id !== id) return;
    reward?.clear();
    reward = starReward(root, { added, have }, gameForReader(game, uid, id), rewardWord(key, log));
    game = undefined;
    dockReward(true);
  }
  function statistics() {
    if (!uid || school || data?.access !== 'master') return;
    const epoch = version, parent = uid;
    frame('워드버스 · 마스터', '재방문율');
    const panel = make(dialog, 'div', 'return-report');
    const active = () => dialog.open && panel.isConnected && uid === parent &&
      version === epoch && data?.access === 'master';
    make(panel, 'p', 'family-copy', '아이들의 방문 날짜를 집계하고 있어요.').setAttribute('role', 'status');
    const actions = make(dialog, 'div', 'return-actions');
    action(actions, 'quiet-family', '계정으로', () => void reload(false));
    const again = action(actions, 'quiet-family', '새로고침', statistics);
    again.disabled = true;
    void svc.readRetention(parent, active).then(stats => {
      if (stats && active()) showRetention(panel, stats, reviewLink);
    }).catch(() => {
      if (!active()) return;
      panel.replaceChildren();
      make(panel, 'p', 'family-alert', '집계하지 못했어요. 마스터 권한과 인터넷 연결을 확인한 뒤 다시 시도해 주세요.');
    }).finally(() => { again.disabled = false; });
  }
  const reportSelector = '.return-report, .family-list, .family-summary';
  dialog.addEventListener('close', () => {
    if (!dialog.open && dialog.querySelector(reportSelector)) dialog.replaceChildren();
  });
  function viewChild(id: string, back: () => void) {
    const child = data?.children.find(c => c.id === id);
    if (!uid || school || !child) return;
    frame('학부모 리포트 · 기본편', child.name + '의 한 주');
    action(dialog, 'quiet-family parent-back', '아이 목록으로', back);
    report(dialog, child.book.week);
    action(dialog, 'quiet-family', '아이 목록으로', back);
  }
  function parentList() {
    if (!uid || school || !data) return;
    frame(data.parent + ' 님의 통합 계정', '학부모 리포트');
    const list = make(dialog, 'div', 'family-list');
    make(list, 'p', 'family-copy', data.children.length
      ? '아이를 고르면 한 주 동안의 변화와 함께 나눌 이야기를 볼 수 있어요.'
      : '이 계정에 연결된 아이가 없어요. 아이가 학습한 기기에서 같은 계정으로 기록을 연결해 주세요.');
    for (const {id, name, planet: face} of data.children) {
      const row = btn(list, 'parent-child', name + ' 학부모 리포트', () => viewChild(id, parentList));
      planet(row, face);
      make(row, 'span', '', name);
      make(row, 'small', '', '리포트 보기  ›');
    }
    action(dialog, 'quiet-family', '새로고침', () => location.reload());
    action(dialog, 'quiet-family', '계정으로', () => void reload(false));
    make(dialog, 'p', 'family-foot', '공용 기기에서는 확인 후 계정에서 로그아웃해 주세요.');
  }
  function choose() {
    if (!data) return;
    frame(
      data.parent + ' 님의 통합 계정' + (data.access === 'master' ? ' · 마스터' : ''),
      data.children.length ? '누구의 우주로 갈까?' : '첫 우주를 만들어 볼까?',
    );
    const line = make(dialog, 'div', 'sync-note');
    line.setAttribute('role', 'status');
    showStatus();
    if (!data.children.length)
      make(
        dialog,
        'p',
        'family-copy',
        '아이의 별명과 프로필 그림을 골라 주세요. 탐험 진도와 발견한 별, 비행선은 아이별로 저장돼요.',
      );
    if (!school && data.access === 'master')
      action(dialog, 'quiet-family return-open', '재방문율 보기', statistics);
    if (fullAccess(data.access)) {
      const holder = make(dialog, 'div', 'preview-entry');
      const peek = action(holder, 'quiet-family', '전체 수업 미리보기', preview);
      icon(peek, 'book-open');
      make(
        holder,
        'p',
        'family-foot',
        '365일 수업과 편지를 모두 볼 수 있어요. 미리보기는 아이 진도에 남지 않아요.',
      );
    } else {
      make(
        dialog,
        'p',
        'family-foot',
        '다른 기기에서도 이 계정으로 로그인하고 같은 아이를 고르면 진도와 비춤 우주가 이어져요.',
      );
    }
    if (mergeFrom)
      action(dialog, 'quiet-family', '나중에 할게요', () => {
        defer(true);
        returnHome();
      });
    if (pendingStudy()) {
      if (deferImport) {
        action(dialog, 'quiet-family', '이 기기 기록 합치기', () => {
          defer(false);
          choose();
        });
      } else {
        make(dialog, 'p', 'family-foot', '우주를 고르면 이 기기의 기록을 합칠지 물어볼게요.');
      }
    }
    const list = make(dialog, 'div', 'children');
    for (const child of data.children) {
      const row = make(list, 'div', 'child-row');
      const active = current?.id === child.id;
      const pick = btn(row, 'child-open', child.name + '의 우주로 가기', () => enter(child));
      pick.setAttribute('aria-pressed', String(active));
      planet(pick, child.planet);
      const info = make(pick, 'span');
      make(info, 'b', '', child.name + (active ? ' · 탐험 중' : ''));
      const book = child.book;
      make(
        info,
        'small',
        '',
        '정답 ' + completed(book) + ' / ' + total + ' · 별 ' + book.stars.found.length + '개',
      );
      const track = make(info, 'progress') as HTMLProgressElement;
      track.value = completed(book);
      track.max = total;
      track.setAttribute('aria-label', '탐험 진도');
      const edit = btn(row, 'only', child.name + '의 우주 편집', () => editProfile(child));
      icon(edit, 'pencil');
      btn(
        row,
        'report-link',
        child.name + ' 학습 리포트',
        () => viewChild(child.id, choose),
        '학부모 리포트  ›',
      );
    }
    const purse = make(dialog, 'p', 'family-foot coin-purse');
    make(purse, 'b', '', '나만의 놀이터 별');
    purse.append(' 매일 첫 접속에 2별, 새 수업을 마치면 1별을 받아요. 비춤 우주에서는 놀이마다 하루 한 번, 목표를 이루면 1~3별을 받아요. 놀이터 1별은 통장의 1코인이에요. ');
    if (data.sharedCoins)
      purse.append('가족 코인 ' + data.sharedCoins + '개는 놀이터에서 나눌 수 있어요. ');
    const play = make(purse, 'a', '', '놀이터 가기') as HTMLAnchorElement;
    play.href = '/playground/';
    purse.append(' · ');
    const bookLink = make(purse, 'a', '', '코인 통장') as HTMLAnchorElement;
    bookLink.href = '/playground/?coins=1';
    const add = action(dialog, 'primary-family', '아이 우주 만들기', () => editProfile());
    icon(add, 'plus');
    controls();
    refresh();
  }
  function editProfile(existing?: Child) {
    if (!uid || !data) return;
    const epoch = version,
      parent = uid;
    frame(data.parent + ' 님의 통합 계정', existing ? '아이 프로필 수정' : '아이 우주 만들기');
    const pending = !existing && !deferImport ? pendingStudy() : undefined;
    if (pending) {
      const book = pending.book;
      const summary = make(dialog, 'div', 'first-journey');
      make(
        summary,
        'strong',
        '',
        (pending.source === 'sample' ? '이번 체험' : '이 기기의 탐험') +
          ' · 푼 문제 ' +
          completed(book) +
          '개 · 별 ' +
          book.stars.found.length +
          '개',
      );
      make(summary, 'p', '', '이 기록이 우리 아이의 것이라면 별명을 정하고 내 우주에 담아 주세요.');
    }
    const form = make(dialog, 'form', 'family-form') as HTMLFormElement;
    const input = entry(form, '아이 별명', 'text', 'off', '예) 반짝이');
    input.value = existing?.name ?? '';
    make(form, 'p', 'family-foot', '실명 대신 별명을 써 주세요. 1~10자로 정할 수 있어요.');
    const fieldset = make(form, 'fieldset', 'orbit-picker');
    make(fieldset, 'legend', '', '프로필 그림');
    const initial = existing?.planet ?? data.children.length % art.length;
    const radios = art.map((_, i) => {
      const label = make(fieldset, 'label');
      const radio = make(label, 'input') as HTMLInputElement;
      radio.type = 'radio';
      radio.name = 'planet';
      radio.setAttribute('aria-label', planets[i]);
      radio.checked = i === initial;
      planet(label, i);
      return radio;
    });
    const alert = submit(
      form,
      existing ? '변경 저장' : pending ? '이 기록으로 우주 만들기' : '만들고 들어가기',
      async () => {
        if (epoch !== version || savingImport) return;
        const name = cleanName(input.value),
          planet = radios.findIndex((r) => r.checked);
        if (!validName(name)) {
          alert.textContent = '별명을 1~10자로 입력해 주세요.';
          return;
        }
        const profile = { name, planet };
        if (pending && !sameStudy(pending)) {
          alert.textContent = '기기 기록이 바뀌었어요. 돌아가서 다시 확인해 주세요.';
          return;
        }
        // Create and import in a single transaction. Do not consume the source on failure.
        savingImport = true;
        const buttons = dialog.querySelectorAll('button');
        buttons.forEach((b) => (b.disabled = true));
        try {
          const child = existing
            ? await svc.update(parent, existing.id, { edit: profile })
            : await svc.update(parent, svc.newId(), {
                create: profile,
                book: pending?.book ?? journal(),
              });
          if (epoch !== version || !data) return;
          if (existing) {
            Object.assign(existing, profile);
            if (current?.id === child.id) Object.assign(current, profile);
            showTitle();
            if (dialog.open) choose();
          } else {
            data.children.push(child);
            if (pending) finishImport(child, pending);
            else if (dialog.open && form.isConnected) enter(child);
          }
        } finally {
          savingImport = false;
          buttons.forEach((b) => (b.disabled = false));
        }
      },
    );
    if (pending) offerDeviceInstead(pending, () => editProfile());
    if (pending)
      action(dialog, 'quiet-family', '이 기록은 빼고 새로 시작하기', () => {
        defer(true);
        editProfile();
      });
    action(dialog, 'quiet-family', '돌아가기', choose);
  }
  function waiting() {
    frame('비춤 어휘 · 비춤 픽쳐북', '우주를 찾고 있어요');
    make(dialog, 'p', 'family-copy', '잠시만 기다려 주세요.');
  }
  let resetTimer: number | undefined;
  function recheck(delay?: number) {
    window.clearTimeout(resetTimer);
    resetTimer =
      delay === undefined
        ? undefined
        : window.setTimeout(() => {
            if (loading) recheck(1000);
            else void reload(false);
          }, delay + 250);
  }
  async function reload(restore: boolean) {
    if (!uid || loading) return;
    if (savingImport) {
      recheck(1000);
      return;
    }
    const epoch = version;
    loading = true;
    if (dialog.open) waiting();
    try {
      const reportOnly = restore && (requestedParents || requestedStats);
      const result = await svc.family(uid, reportOnly);
      if (epoch !== version) return;
      recheck(result.wait);
      const changed = data && result.access !== data.access;
      data = result;
      if (!reportOnly) queue?.recover(data.children);
      if (restore && requestedParents) {
        requestedParents = false;
        return parentList();
      }
      if (restore && requestedStats) {
        requestedStats = false;
        if (data.access === 'master') return statistics();
        frame('워드버스', '마스터 통계');
        make(dialog, 'p', 'family-alert', '재방문율은 마스터 계정에서 확인할 수 있어요.');
        action(dialog, 'quiet-family', '계정으로', () => void reload(false));
        return;
      }
      if (school) {
        const student = data.children.find((c) => c.id === result.room?.childId);
        if (!student) return location.replace('/picbook/school/');
        if (restore || changed || current?.id !== student.id) enter(student);
        else acceptJournal(student.id, student.book);
        return;
      }
      const selected = data.children.find((c) => c.id === current?.id);
      const restarted = selected?.book.afterReset && current && !current.book.afterReset;
      if (selected && current) {
        selected.book = combine(selected.book, current.book);
        current = selected; // Same reader, keep the current study signal.
        if(restarted) bindPost(selected);
        else receivePost(selected);
        if (!changed && !restarted) syncPlanet?.(selected.book);
      }
      if ((changed || restarted) && (current || previewing)) {
        if (current && selected) select(journal(selected.book), data.access);
        else {
          previewing = false;
          changeReader();
          remember();
          select(journal(), 'free');
          showTitle();
        }
      }
      if (restore) {
        let id: string | null = null;
        try {
          id = sessionStorage.getItem('malbit:child:' + uid);
        } catch {
          /* choose manually */
        }
        if (id === 'preview' && fullAccess(data.access) && !mergeFrom && !pendingStudy()) {
          preview();
          return;
        }
        const last = data.children.find((c) => c.id === id);
        if (last) {
          enter(last);
          return;
        }
      }
      if (restore && !deferImport && pendingStudy()) {
        if (!data.children.length) return editProfile();
        if (data.children.length === 1) return enter(data.children[0]);
      }
      if (restore || dialog.open) choose();
    } catch (e) {
      if (epoch !== version) return;
      if (resetTimer !== undefined) recheck(15000);
      if (dialog.open || restore) {
        frame('통합 계정', '우주를 불러오지 못했어요');
        make(dialog, 'p', 'family-alert', message(e));
        action(dialog, 'primary-family', '다시 시도', () => void reload(restore));
        controls();
      }
    } finally {
      if (epoch === version) loading = false;
    }
  }
  function session(next: string | null) {
    if (ready && uid === next) return;
    if (dialog.querySelector(reportSelector)) dialog.replaceChildren();
    const initial = !ready;
    if (!initial || !next || next !== game?.uid) game = undefined;
    root.querySelector('.linked-notice')?.remove();
    ready = true;
    version++;
    recheck();
    queue?.close();
    queue = undefined;
    if (!initial && uid) {
      remember();
      defer(false);
    }
    changeReader();
    previewing = false;
    // Drop the previous view before waiting on Firestore. Guest progress and
    // an unselected account must never unlock the next child's lessons.
    deferImport = false;
    if (next && initial && !mergeFrom) {
      try {
        deferImport = !!sessionStorage.getItem('malbit:defer:' + next);
      } catch {
        /* Ask again. */
      }
    }
    const visitor = guestBook();
    lock(guestNeedsLogin(visitor.week) || !!(next && !deferImport && pendingStudy()));
    if (next || !initial) select(next || locked ? journal() : visitor, 'free');
    data = undefined;
    loading = false;
    status = 'saved';
    uid = next;
    showTitle();
    if (!next) {
      if (locked) return signIn();
      if (school) return location.replace('/picbook/school/');
      const requested = new URLSearchParams(location.search).get('login') === '1';
      if (initial && requested) history.replaceState(history.state, '', '?start=1');
      if (initial && (dialog.open || requested || requestedStats || requestedParents)) signIn();
      else dialog.close();
      return;
    }
    if (locked && !dialog.open) waiting();
    queue = new Outbox(
      next,
      async (id, book) => {
        const saved = await svc.update(next, id, { book });
        if (uid === next) acceptJournal(id, saved.book);
        if (uid === next && 'coins' in saved) paid(id, saved.coins, saved.rewarded, saved.book.week);
        return saved;
      },
      (s) => {
        status = s;
        showTitle();
        showStatus();
      },
    );
    void reload(true);
  }
  function start() {
    import('./picbook')
      .then((api) => {
        svc = api;
        svc.observe(session);
      })
      .catch(() => {
        if (dialog.open) {
          frame('통합 계정', '연결을 확인해 주세요');
          action(dialog, 'primary-family', '다시 불러오기', () => location.reload());
        }
        trigger.onclick = () => location.reload();
      });
  }
  root.addEventListener('lesson-completed', () => {
    if (uid && current && !previewing && data?.room?.childId === current.id)
      void svc.learned(uid).catch(() => {});
  });
  if (school || locked || requestedParents || requestedStats) waiting();
  trigger.onclick = () => {
    if (school) return location.assign('/picbook/school/');
    if (!ready || loading) waiting();
    else if (!uid) signIn();
    else {
      waiting();
      void reload(false);
    }
  };
  function acceptJournal(id: string, saved: Journal) {
    if (!current || current.id !== id || previewing) return;
    if (saved.afterReset && !current.book.afterReset) {
      void reload(false);
      return;
    }
    current.book = combine(current.book, saved);
    syncPlanet?.(current.book);
  }
  let refreshing = false;
  async function resume() {
    if (document.hidden) return;
    visit();
    void queue?.flush();
    if (!uid || !current || previewing || refreshing || loading || !navigator.onLine) return;
    const epoch = version, id = current.id;
    refreshing = true;
    try {
      const latest = await svc.readerChild(uid, id);
      if (latest && version === epoch) {
        receivePost(latest);
        acceptJournal(id, latest.book);
      }
    } catch {
      // Never replace the local book or the outbox after a failed read.
    } finally {
      refreshing = false;
    }
  }
  window.addEventListener('online', resume);
  window.addEventListener('pageshow', resume);
  document.addEventListener('visibilitychange', resume);
  showTitle();
  start();
  return (book: Journal) => {
    if (!current) {
      if (!uid && !school && !locked) saveGuest(book);
      return;
    }
    current.book = combine(current.book, book);
    queue?.stage(current.id, current.book);
  };
}
