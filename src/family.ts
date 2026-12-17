import { fullAccess, type Access } from './access';
import { art } from './sky';
import { icon, btn, make } from './ui';
import { refresh } from './icons';
import { days } from './expedition';
import {
  guestBook,
  saveGuest,
  cleanName,
  validName,
  journal,
  hasProgress,
  completed,
  combine,
  type Journal,
  type Child,
  type Family,
} from './journal';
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
  if (key === 'input') return '픽북 아이디는 영문과 숫자로 4~16자예요. 비밀번호도 입력해 주세요.';
  if (key === 'progress') return '이미 기록이 있는 우주예요. 다시 열어 확인해 주세요.';
  if (key === 'duplicate') return '같은 별명이 있어요. 다른 별명을 골라 주세요.';
  if (key === 'missing')
    return '픽북 회원 정보를 찾지 못했어요. 픽북에서 한 번 로그인한 뒤 다시 시도해 주세요.';
  if (key === 'auth/too-many-requests') return '잠시 뒤에 다시 시도해 주세요.';
  if (key?.startsWith('auth/') && key !== 'auth/network-request-failed')
    return '픽북 아이디와 비밀번호를 확인해 주세요.';
  if (key === 'permission-denied')
    return '계정의 저장 권한을 확인할 수 없어요. 픽북에 다시 로그인해 주세요.';
  return '연결이 끊겼어요. 인터넷 연결을 확인하고 다시 시도해 주세요.';
}

export function setupFamily(
  root: HTMLElement,
  select: (book: Journal, access: Access, preview?: boolean) => void,
  school = false,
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
  let previewing = false;
  let status: SyncState = 'saved',
    version = 0,
    ready = false,
    loading = false;
  const pending = () => status === 'waiting' || status === 'memory';
  function showTitle() {
    root.classList.toggle('signed-in', Boolean(uid));
    trigger.replaceChildren();
    const label = current
      ? current.name
      : previewing
        ? '전체 미리보기'
        : uid
          ? '우주 선택'
          : '픽북 로그인';
    const full = current ? current.name + '의 우주 · ' + statusText[status] + ' · 아이 변경' : label;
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
    const x = btn(dialog, 'close-family only', '닫기', () => dialog.close());
    icon(x, 'x');
    make(dialog, 'small', 'family-kicker', kicker);
    make(dialog, 'h2', '', title).id = 'family-title';
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
    x.focus({ preventScroll: true });
    refresh();
  }
  function action(parent: HTMLElement, cls: string, label: string, act: () => void) {
    return btn(parent, cls, label, act, label);
  }
  function entry(form: HTMLElement, label: string, kind: string, auto: string, placeholder: string) {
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
    frame('부모님과 함께', '픽북 계정으로 로그인');
    action(dialog, 'quiet-family', '통합 홈 · 회원가입', () => location.assign('/picbook/together/'));
    make(
      dialog,
      'p',
      'family-copy',
      '픽북에서 쓰던 아이디로 아이마다 다른 우주를 만들어요. 다른 기기에서도 이어서 탐험할 수 있어요.',
    );
    const form = make(dialog, 'form', 'family-form') as HTMLFormElement;
    const id = entry(form, '픽북 아이디', 'text', 'username', '영문과 숫자 4~16자');
    const password = entry(form, '비밀번호', 'password', 'current-password', '픽북 비밀번호');
    submit(form, '로그인', async () => {
      await svc.login(id.value, password.value);
      password.value = '';
    });
    const signup = make(
      dialog,
      'a',
      'family-link',
      '회원가입하고 나만의 우주를 완성해 볼래?',
    ) as HTMLAnchorElement;
    signup.href = '/picbook/signup?universe=1';
    signup.target = '_blank';
    signup.rel = 'noopener noreferrer';
    action(dialog, 'quiet-family', '학교 코드 등록', () => location.assign('/picbook/school/'));
    action(dialog, 'quiet-family', '로그인 없이 체험하기', () => location.assign('?trial=1'));
    make(
      dialog,
      'p',
      'family-foot',
      '체험 기록은 이 브라우저에만 남아요. 픽북의 기기 전용 체험 계정은 연결되지 않아요.',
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
    previewing = true;
    current = undefined;
    remember('preview');
    dialog.close();
    select(journal(), data.access, true);
    showTitle();
  }
  function enter(child: Child) {
    if (!data) return;
    previewing = false;
    current = child;
    remember(child.id);
    dialog.close();
    select(journal(child.book), data.access);
    showTitle();
  }
  function controls() {
    const bar = make(dialog, 'div', 'family-bar');
    action(bar, 'quiet-family', '코드 등록', () => location.assign('/picbook/school/'));
    action(bar, 'quiet-family', '통합 홈', () => location.assign('/picbook/together/'));
    if (data?.access === 'master')
      action(bar, 'quiet-family', '회원 관리', () => location.assign('/picbook/members/'));
    action(bar, 'quiet-family', '픽북 로그아웃', async () => {
      try {
        await svc.logout();
      } catch (e) {
        make(dialog, 'p', 'family-alert', message(e));
      }
    });
    make(dialog, 'p', 'family-foot', '이 브라우저의 픽북에서도 로그아웃돼요.');
  }
  function showStatus() {
    const area = dialog.querySelector<HTMLElement>('.sync-note');
    if (!area) return;
    area.replaceChildren();
    if (pending()) {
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
  function choose() {
    if (!data) return;
    frame(
      data.parent + ' 님의 픽북 계정' + (data.access === 'master' ? ' · 마스터' : ''),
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
        '아이의 별명과 행성을 골라 주세요. 탐험 진도와 발견한 별을 아이별로 모아 둘게요.',
      );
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
        '아이마다 1일 차부터 시작해요. 별 여섯 개를 모으면 다음 수업이 바로 열려요.',
      );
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
        '탐험 ' + completed(book) + ' / ' + total + ' · 모은 별 ' + book.stars.found.length + '개',
      );
      const track = make(info, 'progress') as HTMLProgressElement;
      track.value = completed(book);
      track.max = total;
      track.setAttribute('aria-label', '탐험 진도');
      const edit = btn(row, 'only', child.name + '의 우주 편집', () => editProfile(child));
      icon(edit, 'pencil');
    }
    const add = action(dialog, 'primary-family', '아이 우주 만들기', () => editProfile());
    icon(add, 'plus');
    controls();
    refresh();
  }
  function editProfile(existing?: Child) {
    if (!uid || !data) return;
    const epoch = version,
      parent = uid;
    frame(data.parent + ' 님의 픽북 계정', existing ? '내 우주 꾸미기' : '아이 우주 만들기');
    const form = make(dialog, 'form', 'family-form') as HTMLFormElement;
    const input = entry(form, '아이 별명', 'text', 'off', '예) 반짝이');
    input.value = existing?.name ?? '';
    make(form, 'p', 'family-foot', '실명 대신 별명을 써 주세요. 1~10자로 정할 수 있어요.');
    const fieldset = make(form, 'fieldset', 'orbit-picker');
    make(fieldset, 'legend', '', '내 행성');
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
    const guest = guestBook();
    let copy: HTMLInputElement | undefined;
    if (
      (!existing || (!existing.book.afterReset && !hasProgress(existing.book))) &&
      hasProgress(guest)
    ) {
      const block = make(form, 'label', 'copy-guest');
      copy = make(block, 'input') as HTMLInputElement;
      copy.type = 'checkbox';
      make(block, 'span', '', '이 기기의 체험 기록을 이 아이에게 복사하기');
      make(
        form,
        'p',
        'family-foot',
        '푼 문제 ' +
          completed(guest) +
          '개 · 모은 별 ' +
          guest.stars.found.length +
          '개. 원래 기록은 이 기기에 남아요.',
      );
    }
    const alert = submit(form, existing ? '변경 저장' : '만들고 들어가기', async () => {
      const name = cleanName(input.value),
        planet = radios.findIndex((r) => r.checked);
      if (!validName(name)) {
        alert.textContent = '별명을 1~10자로 입력해 주세요.';
        return;
      }
      const profile = { name, planet };
      const child = existing
        ? await svc.update(parent, existing.id, {
            edit: profile,
            copy: copy?.checked ? guest : undefined,
          })
        : await svc.update(parent, svc.newId(), {
            create: profile,
            book: copy?.checked ? guest : journal(),
          });
      if (epoch !== version || !data) return;
      if (existing) {
        Object.assign(existing, profile);
        if (copy?.checked) existing.book = child.book;
        if (current?.id === child.id) {
          Object.assign(current, profile);
          if (copy?.checked) {
            enter(child);
            return;
          }
        }
        showTitle();
        if (dialog.open) choose();
      } else {
        data.children.push(child);
        if (dialog.open && form.isConnected) enter(child);
      }
    });
    action(dialog, 'quiet-family', '돌아가기', choose);
  }
  function waiting() {
    frame('말빛 · 픽북', '우주를 찾고 있어요');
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
    const epoch = version;
    loading = true;
    if (dialog.open) waiting();
    try {
      const result = await svc.family(uid);
      if (epoch !== version) return;
      recheck(result.wait);
      const changed = data && result.access !== data.access;
      data = result;
      queue?.recover(data.children);
      if (school) {
        const student = data.children.find((c) => c.id === result.room?.childId);
        if (!student) return location.replace('/picbook/school/');
        if (restore || changed || current?.id !== student.id) enter(student);
        return;
      }
      const selected = data.children.find((c) => c.id === current?.id);
      const restarted = selected?.book.afterReset && current && !current.book.afterReset;
      if (selected && current) {
        selected.book = combine(selected.book, current.book);
        current = selected;
      }
      if ((changed || restarted) && (current || previewing)) {
        if (current && selected) select(journal(selected.book), data.access);
        else {
          previewing = false;
          current = undefined;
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
        if (id === 'preview' && fullAccess(data.access)) {
          preview();
          return;
        }
        const last = data.children.find((c) => c.id === id);
        if (last) {
          enter(last);
          return;
        }
      }
      if (restore || dialog.open) choose();
    } catch (e) {
      if (epoch !== version) return;
      if (resetTimer !== undefined) recheck(15000);
      if (dialog.open || restore) {
        frame('픽북 계정', '우주를 불러오지 못했어요');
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
    const initial = !ready;
    ready = true;
    version++;
    recheck();
    queue?.close();
    queue = undefined;
    if (!initial && uid) remember();
    current = undefined;
    previewing = false;
    // Drop the previous view before waiting on Firestore. Guest progress and
    // an unselected account must never unlock the next child's lessons.
    if (next || !initial) select(next ? journal() : guestBook(), 'free');
    data = undefined;
    loading = false;
    status = 'saved';
    uid = next;
    showTitle();
    if (!next) {
      if (school) return location.replace('/picbook/school/');
      if (dialog.open && initial) signIn();
      else dialog.close();
      return;
    }
    queue = new Outbox(
      next,
      (id, book) => svc.update(next, id, { book }),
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
          frame('픽북 계정', '연결을 확인해 주세요');
          action(dialog, 'primary-family', '다시 불러오기', () => location.reload());
        }
        trigger.onclick = () => location.reload();
      });
  }
  root.addEventListener('lesson-completed', () => {
    if (uid && current && !previewing && data?.room?.childId === current.id)
      void svc.learned(uid).catch(() => {});
  });
  if (school) waiting();
  trigger.onclick = () => {
    if (school) return location.assign('/picbook/school/');
    if (!ready || loading) waiting();
    else if (!uid) signIn();
    else {
      waiting();
      void reload(false);
    }
  };
  window.addEventListener('online', () => void queue?.flush());
  showTitle();
  start();
  return (book: Journal) => {
    if (!current) {
      if (!uid && !school) saveGuest(book);
      return;
    }
    current.book = combine(current.book, book);
    queue?.stage(current.id, current.book);
  };
}
