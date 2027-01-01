import { guestKey, visits, closeGuest } from './lib/guestKey';
import { recorder } from './guestStudy';
import { readParentLetter, type ParentLetter } from './parentLetter';
import { readCoupon, voucherId } from './couponClock';
import { inCohort, resetDelay, resetMarker } from './memberReset';
import { accountAccess } from './access';
import { retention } from './retention';
import { creditVisit, watchVisits, hostingDay } from './dailyStars';
import { appendCoin, logField } from './coinLog';
import { coinField, rewardedLessons, coinsGot, coinsLeft } from './coins';
import { googleAvailable } from './lib/googleAvailability';
import { initializeApp } from 'firebase/app';
import {
  connectAuthEmulator,
  getAuth,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
} from 'firebase/auth';
import {
  connectFirestoreEmulator,
  doc,
  FieldPath,
  getDoc,
  getDocs,
  query,
  orderBy,
  documentId,
  startAfter,
  limit,
  collection,
  serverTimestamp,
  Timestamp,
  deleteField,
  updateDoc,
  setDoc,
  getFirestore,
  runTransaction,
} from 'firebase/firestore/lite';
import {
  journal,
  cloudJournal,
  cleanName,
  mergeGuest,
  combine,
  loginEmail,
  parseFamily,
  validId,
  validName,
  validPlanet,
  type Journal,
  type Profile,
} from './journal';

// Public web config and named Firebase app match 비춤 픽쳐북. The shared Pages origin
// lets Firebase Auth restore its own session. Never read 비춤 픽쳐북's local account cache.
const config = {
  apiKey: 'AIzaSyAmA34l0F5fN4cgEDRfRctYgFK88-geMlE',
  authDomain: 'picbook-app-f0ce0.firebaseapp.com',
  projectId: 'picbook-app-f0ce0',
  messagingSenderId: '147099916012',
  appId: '1:147099916012:web:7a0070165c4d033c0937c9',
};
const demo = import.meta.env.VITE_PICBOOK_EMULATOR === '1';
const app = initializeApp(
  demo
    ? {
        apiKey: 'demo-key',
        appId: 'demo-wordverse-web',
        authDomain: 'demo-wordverse.firebaseapp.com',
        projectId: 'demo-wordverse',
      }
    : config,
  'picbook',
);
const auth = getAuth(app);
const db = getFirestore(app);
if (demo) {
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
  connectFirestoreEmulator(db, '127.0.0.1', 8790);
}
export function canUseGoogle() {
  return googleAvailable(config.apiKey, demo);
}
export function observe(callback: (uid: string | null) => void) {
  return onAuthStateChanged(auth, (u) => callback(u?.uid ?? null));
}
const recordGuest = recorder(async (id, day, done, first) => {
  if (auth.currentUser) throw Error('member');
  const ref = doc(db, visits, id);
  const fields = { day, done, seen: serverTimestamp() };
  if (first) await setDoc(ref, { ...fields, firstAt: serverTimestamp() });
  else await updateDoc(ref, fields);
});
export async function guestAnswer(day: number, done: number) {
  await auth.authStateReady();
  if (!auth.currentUser && navigator.onLine) await recordGuest(day, done);
}
export async function login(id: string, password: string) {
  const email = loginEmail(id);
  if (!email || !password) throw new Error('input');
  await signInWithEmailAndPassword(auth, email, password);
  const visitor = guestKey();
  if (visitor) {
    closeGuest(visitor.id);
    if (visitor.sent) {
      void updateDoc(doc(db, visits, visitor.id), { outcome: 'login', ended: serverTimestamp() }).catch(() => {});
    }
  }
}
export const logout = () => signOut(auth);
function owner(uid: string) {
  if (!uid || uid !== auth.currentUser?.uid) throw new Error('session');
  return doc(db, 'users', uid);
}
export async function classroom(uid: string) {
  owner(uid);
  const member = await getDoc(doc(db, 'school_members', uid));
  if (!member.exists()) return;
  const room = await getDoc(doc(db, 'school_classes', member.get('code')));
  if (!room.exists() || room.get('open') !== true || room.get('until')?.toMillis() <= Date.now())
    return;
  return { childId: String(member.get('childId')), until: Number(room.get('until').toMillis()) };
}
// Read on demand only. Firestore independently restricts users.list to admins.
// Reduce each page immediately. No individual records are returned to the view.
export async function readRetention(uid: string, active: () => boolean) {
  owner(uid);
  if (!(await getDoc(doc(db, 'admins', uid))).exists()) throw Error('permission-denied');
  const summary = retention();
  const size = 60;
  let cursor = '';
  while (active()) {
    owner(uid);
    const request = query(collection(db, 'users'), orderBy(documentId()),
      ...(cursor ? [startAfter(cursor)] : []), limit(size));
    const page = await getDocs(request);
    owner(uid);
    if (!active()) return;
    for (const row of page.docs) {
      const profiles = row.get('wordverseV1');
      if (profiles) {
        for (const child of parseFamily({ wordverseV1: profiles }).children) summary.add(child.book.week,row.id !== uid);
      }
      cursor = row.id;
    }
    if (page.size < size) return summary;
  }
}
export async function learned(uid: string) {
  owner(uid);
  await updateDoc(doc(db, 'school_members', uid), { wordAt: serverTimestamp() });
}
async function paidUntil(uid: string) {
  const passes = await getDocs(collection(owner(uid), 'passes'));
  const user = auth.currentUser;
  const deadlines = await Promise.all(passes.docs.map(async (p) => {
      const entry = p.data();
      if (p.id.startsWith('voucher_')) {
        if (!user || user.uid !== uid || entry.source !== 'key' || p.id !== voucherId(entry.key)) return 0;
        const c = await readCoupon(entry.key, user, demo ? 'demo-wordverse' : config.projectId, demo)
          .catch(() => null);
        return c?.state === 'active' ? Date.parse(c.expiresAt) : 0;
      }
      if (entry.state && entry.state !== 'active') return 0;
      if (p.id === 'all' && !entry.expiresAt) return Infinity;
      if (
        p.id !== 'all' &&
        !(p.id === 'family30' && entry.source === 'toss' && entry.state === 'active') &&
        !(p.id === 'familyGift' && entry.source === 'gift' && entry.state === 'active')
      )
        return 0;
      return Date.parse(entry.expiresAt) || 0;
  }));
  return { until: Math.max(0, ...deadlines), coupon: passes.docs.some(p => p.id.startsWith('voucher_')) };
}
export function watchDailyStars(uid: string, id: string, received: (balance: number) => void) {
  return watchVisits(async day => {
    const gift = await creditVisit(db, auth, uid, id, day);
    if (gift && auth.currentUser?.uid === uid) received(gift.left);
  });
}

export async function family(uid: string, reportOnly = false) {
  const [paid, room, data, admin] = await Promise.all([
    paidUntil(uid).catch(() => ({ until: 0, coupon: false })),
    classroom(uid).catch(() => undefined),
    getDoc(owner(uid)),
    getDoc(doc(db, 'admins', uid))
      .then((snapshot) => snapshot.exists())
      .catch(() => false),
  ]);
  owner(uid);
  if (!data.exists()) throw new Error('missing');
  // The admin collection is read-only to clients. Never grant access from
  // browser preview flags or writable fields on the family document.
  const user = auth.currentUser!;
  const created = user.metadata.creationTime;
  const until = Math.max(paid.until, room?.until ?? 0);
  const access = admin || until > Date.now() ? accountAccess(admin, created) : 'free';
  const withExpiry = (wait?: number) => {
    const next = Math.min(
      wait ?? Infinity,
      room || (paid.coupon && paid.until > Date.now()) ? 60000 : Infinity,
      until > Date.now() ? until - Date.now() : Infinity,
    );
    return {
      access,
      room,
      wait: Number.isFinite(next) ? Math.max(0, Math.min(2000000000, next)) : undefined,
    };
  };
  let wait: number | undefined;
  // Opening a report must not migrate a legacy book or schedule a reader reset.
  if (reportOnly) return { ...parseFamily(data.data()), access, room, wait };
  if (inCohort(created) && data.get(resetMarker) !== true) {
    // Auth's server-issued timestamp avoids relying on a child's device clock.
    const token = await user.getIdTokenResult(true);
    const parent = owner(uid);
    wait = resetDelay(created, token.issuedAtTime, false);
    if (wait === 0) {
      const updated = await runTransaction(db, async (tx) => {
        const snapshot = await tx.get(parent);
        owner(uid);
        if (!snapshot.exists()) throw new Error('missing');
        const family = parseFamily(snapshot.data());
        if (resetDelay(created, token.issuedAtTime, snapshot.get(resetMarker) === true) !== 0)
          return family;
        // Write the marker and all profiles atomically. Legacy tabs can only
        // write "book", so their stale progress cannot overwrite bookV2.
        const changes: unknown[] = [];
        for (const child of family.children) {
          child.book = journal({ afterReset: true });
          changes.push(
            new FieldPath('wordverseV1', child.id, 'book'),
            journal(),
            new FieldPath('wordverseV1', child.id, 'bookV2'),
            child.book,
          );
        }
        tx.update(parent, resetMarker, true, ...changes);
        return family;
      });
      return { ...updated, ...withExpiry() };
    }
  }
  return { ...parseFamily(data.data()), ...withExpiry(wait) };
}
export function newId() {
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), (x) =>
    x.toString(16).padStart(2, '0'),
  ).join('');
}

// Read only the signed-in family's existing document when returning to a device.
export async function readerChild(uid: string, id: string) {
  const snapshot = await getDoc(owner(uid));
  owner(uid);
  return parseFamily(snapshot.data()).children.find(c => c.id === id);
}

// A separately scoped one-time letter, never part of a lesson save or an export.
export function changeParentLetter(uid:string,id:string,reset:boolean,active:()=>boolean,
    change:{send:ParentLetter}|{open:number}) {
  const ref=owner(uid);
  if(!validId(id) || !active()) throw Error('session');
  return runTransaction(db,async tx=>{
    const snap=await tx.get(ref);
    owner(uid);
    const child=parseFamily(snap.data()).children.find(c=>c.id===id);
    if(!active() || !child || !!child.book.afterReset!==reset) throw Error('session');
    const source=reset?'bookV2':'book';
    const path=new FieldPath('wordverseV1',id,'parentLetterV1');
    if('send' in change) {
      if(child.parentLetter) return 'exists' as const;
      const letter=readParentLetter({...change.send,source,opened:false},source,child.book.week.steps);
      if(!letter) throw Error('progress');
      tx.update(ref,path,{...letter,source});
    } else {
      if(!child.parentLetter || change.open!==child.parentLetter.at) throw Error('letter');
      if(!child.parentLetter.opened) tx.update(ref,new FieldPath('wordverseV1',id,'parentLetterV1','opened'),true);
    }
    return 'sent' as const;
  });
}

// Update only the chosen child's nested fields. Re-read on contention so two
// devices never overwrite a sibling, the bookshelf, purchases or 비춤 픽쳐북 edits.
export function update(
  uid: string,
  id: string,
  change:
    | { create: Profile; book: Journal }
    | { edit: Profile }
    | { book: Journal }
    | { device: Journal; reset: boolean },
) {
  const parent = owner(uid);
  if (!validId(id)) throw new Error('invalid');
  return runTransaction(db, async (tx) => {
    const doc = await tx.get(parent);
    owner(uid);
    if (!doc.exists()) throw new Error('missing');
    const { children } = parseFamily(doc.data());
    const child = children.find((c) => c.id === id);
    const path = (...fields: string[]) => new FieldPath('wordverseV1', id, ...fields);
    if ('create' in change || 'edit' in change) {
      const info = 'create' in change ? change.create : change.edit;
      const name = cleanName(info.name),
        planet = info.planet;
      if (!validName(name) || !validPlanet(planet)) throw new Error('invalid');
      if (children.some((c) => c.id !== id && c.name.toLowerCase() === name.toLowerCase()))
        throw new Error('duplicate');
      if ('create' in change) {
        if (doc.get(path()) !== undefined) throw new Error('duplicate');
        const entry = { name, planet, createdAt: Date.now() };
        tx.update(parent, path(), { ...entry, ...cloudJournal(change.book) });
        return { id, ...entry, book: change.book };
      }
      if (!child) throw new Error('missing');
      tx.update(parent, path('name'), name, path('planet'), planet);
      return { ...child, name, planet };
    }
    if (!child) throw new Error('missing');
    if ('device' in change && !!child.book.afterReset !== change.reset) throw new Error('progress');
    const book =
      'device' in change ? mergeGuest(child.book, change.device) : combine(child.book, change.book);
    const active = doc.get(path('bookV2')) !== undefined ? 'bookV2' : 'book';
    // Counted against the stored book inside the transaction, so a retry, a replay
    // or a second device never pays twice. Guest work was done before signing in.
    const lessons = 'device' in change ? [] : rewardedLessons(child.book.week, book.week);
    const added = lessons.length;
    const purse = doc.get(path(coinField));
    const stored = cloudJournal(book);
    const changes: unknown[] = [path('savedAt'), serverTimestamp()];
    if (stored.worldV1) changes.push(path('worldV1'), stored.worldV1);
    if (stored.journeyV1) changes.push(path('journeyV1'), stored.journeyV1);
    if (stored.transferV1) changes.push(path('transferV1'),stored.transferV1);
    if (stored.returnsV1) changes.push(path('returnsV1'), stored.returnsV1);
    if (stored.mailV1) changes.push(path('mailV1'), stored.mailV1);
    if (stored.keepsakesV1) changes.push(path('keepsakesV1'), stored.keepsakesV1);
    const got = coinsGot(purse) + added;
    const balance = coinsLeft({ ...purse, got });
    if (added) {
      const log = appendCoin(doc.get(path(logField)), {
        kind: 'lesson', ref: lessons.join(','), delta: added, left: balance,
      }, serverTimestamp());
      changes.push(path(coinField, 'got'), got, path(logField), log);
    }
    tx.update(parent, path(active), stored.book, ...changes);
    const latest = 'b' + (book.week.last + 1);
    const rewarded = lessons.includes(latest) ? latest : lessons.at(-1);
    return { ...child, book, balance, rewarded, coins: { added, have: balance } };
  });
}

// One short-lived signal per learning tab. No sentences, answers or typing data.
// Expiry also covers an abrupt close, loss of connectivity or a sign-out.
export function studyPulse(uid: string, reader: string) {
  const slot = 'v_' + crypto.getRandomValues(new Uint32Array(3)).join('_');
  let sent = 0, generation = 0, lastDay = 0;
  let pending = Promise.resolve();
  function queue(active: boolean, day = 0) {
    const turn = ++generation;
    const started = Date.now();
    pending = pending.then(async () => {
      if (turn !== generation || !navigator.onLine) return;
      if (auth.currentUser?.uid !== uid) return;
      const user = doc(db, 'users', uid);
      await runTransaction(db, async tx => {
        const snapshot = await tx.get(user);
        if (!snapshot.exists() || turn !== generation || auth.currentUser?.uid !== uid) return;
        if (active && (document.hidden || Date.now() - started > 15000)) return;
        const current = snapshot.get('studyNowV1') ?? {};
        if (!active && !Object.hasOwn(current, slot)) return;
        // Discard orphaned signals, preserving other children and concurrent tabs.
        const others = Object.entries(current as Record<string, { at?: Timestamp }>).filter(
          ([key, value]) => key !== slot && value?.at instanceof Timestamp &&
            value.at.toMillis() > Date.now() - 180000
        ).slice(-15);
        const next: Record<string, unknown> = Object.fromEntries(others);
        if (active) next[slot] = { reader, at: serverTimestamp(), ...(day ? { day } : {}) };
        // Keep a server timestamp for each of the last three reporting windows.
        // A new lesson after 21:00 must not erase the child's previous attendance.
        const activity: Record<string, unknown> = {};
        if (active && /^[a-f0-9]{32}$/.test(reader)) {
          const field = 'studyWindowsV1.' + reader;
          const last = snapshot.get(field);
          const windows = new Map<number, Timestamp>();
          for (const at of [last?.at, last?.previous, last?.older]) {
            if (!(at instanceof Timestamp)) continue;
            const key = Math.floor((at.toMillis() - 43200000) / 86400000);
            if (!windows.has(key)) windows.set(key, at);
          }
          const [previous, older] = windows.values();
          activity[field] = { at: serverTimestamp(), ...(previous && { previous }), ...(older && { older }) };
        }
        // A single indexed timestamp lets the master find active families
        // beyond the loaded page without scanning the entire directory.
        tx.update(user, {
          ...activity,
          studyNowV1: Object.keys(next).length ? next : deleteField(),
          ...(active ? { studyLastV1: serverTimestamp() } : {}),
        });
      }, { maxAttempts: 3 });
    }).catch(() => {
      if (turn === generation) sent = 0;
    });
  }
  function stop() {
    if (!sent) return;
    sent = 0;
    queue(false);
  }
  function touch(position = 0) {
    const day = Number.isInteger(position) && position > 0 && position <= 365 ? position : 0;
    if (document.hidden || !navigator.onLine || (sent && day === lastDay && Date.now() - sent < 40000)) return;
    lastDay = day;
    sent = Date.now();
    queue(true, day);
  }
  const hide = () => { if (document.hidden) stop(); };
  document.addEventListener('visibilitychange', hide);
  window.addEventListener('pagehide', stop);
  return {
    touch, stop,
    dispose() {
      document.removeEventListener('visibilitychange', hide);
      window.removeEventListener('pagehide', stop);
      stop();
    }
  };
}

// 나의 우주의 놀이 기록. 학습 기록과 다른 칸에 두고, 저장된 것을 다시 읽어 합친 뒤에만 쓴다.
export function spaceBook(uid: string, id: string, merge: (stored: unknown, gold?: unknown) => string | undefined) {
  const ref = owner(uid);
  if (!validId(id)) throw Error('missing');
  return runTransaction(db, async tx => {
    const snapshot = await tx.get(ref);
    owner(uid);
    const profile = snapshot.get(new FieldPath('wordverseV1', id));
    if (!profile || typeof profile !== 'object') throw Error('missing');
    const text = merge(profile.spaceV1, profile.spaceGoldV1);
    if (text === undefined) return;
    if (text.length > 60000) throw Error('too-large');
    tx.update(ref, new FieldPath('wordverseV1', id, 'spaceV1'), text);
  });
}

// Both games read the same child. A sibling switch, reset, or a second device
// winning the same exam cannot overwrite a newer certificate or a study book.
export async function hunter(uid:string, id:string, attempt?:import('./hunter').Attempt) {
  const ref=owner(uid);
  if(!validId(id))throw Error('missing');
  const {hunterState}=await import('./hunter');
  const access=await family(uid);
  owner(uid);
  if(access.room && access.room.childId!==id && access.access!=='master' &&
     (await paidUntil(uid)).until<=Date.now())throw Error('class');
  const paid=access.access!=='free';
  function read(data:Record<string,unknown>){
    owner(uid);
    const child=parseFamily(data).children.find(c=>c.id===id);
    if(!child)throw Error('missing');
    const profiles=data.wordverseV1 as Record<string,Record<string,unknown>>;
    return hunterState(child.book,profiles[id].hunterV1,paid,attempt);
  }
  if(!attempt) {
    const data=(await getDoc(ref)).data()??{};
    const summary=read(data).summary;
    const {hunterBag}=await import('./hunterBag');
    const bag=await hunterBag(data.wordverseV1[id],summary.reset);
    owner(uid);
    return {...summary,bag};
  }
  return runTransaction(db,async tx=>{
    const {proof,summary}=read((await tx.get(ref)).data()??{});
    tx.update(ref,new FieldPath('wordverseV1',id,'hunterV1'),proof);
    return summary;
  });
}

/** 별 도전은 기기별 우주 기록을 합치는 경로와 분리한다. 시작권과 입금 모두 같은 아이의 문서로 직렬화한다. */
export async function arcadeWallet(
  uid: string,
  id: string,
  active: () => boolean,
  command?: import('./voyage/challenge').Command,
) {
  if (!validId(id) || !active() || auth.currentUser?.isAnonymous) throw Error('session');
  const ref = owner(uid);
  const path = (...keys: string[]) => new FieldPath('wordverseV1', id, ...keys);
  const [{ challengeStep }, clock] = await Promise.all([import('./voyage/challenge'), hostingDay()]);
  return runTransaction(db, async (tx) => {
    const snap = await tx.get(ref);
    owner(uid);
    if (!active() || !snap.get(path('name'))) throw Error('session');
    const step = challengeStep(snap.get(path('voyageStarsV1')) ?? {}, clock(), command);
    const wallet = snap.get(path(coinField));
    const got = coinsGot(wallet) + step.delta;
    const balance = coinsLeft({ ...wallet, got });
    if (step.write) {
      const { game } = step.write;
      const fields: unknown[] = [];
      if (step.delta) {
        const log = appendCoin(
          snap.get(path(logField)),
          {
            kind: 'gift',
            ref: 'voyage/' + game,
            delta: step.delta,
            left: balance,
          },
          serverTimestamp(),
        );
        fields.push(path(coinField, 'got'), got, path(logField), log);
      }
      tx.update(ref, path('voyageStarsV1', game), step.write, ...fields);
    }
    return { today: step.today, balance, entry: step.entry };
  });
}

// A monotonically increasing receipt is both the price already spent and the
// single-use exchange number. Retrying an old quote cannot buy a second star.
export async function exchangeGold(uid: string, id: string, active: () => boolean, expected: number) {
  if (!validId(id) || !active() || auth.currentUser?.isAnonymous) throw Error('session');
  const ref = owner(uid);
  const path = (k: string) => new FieldPath('wordverseV1', id, k);
  const [{readBook}, {spentOn}, {goldCount, redeem}] = await Promise.all([
    import('./voyage/book'), import('./voyage/fleet'), import('./voyage/gold'),
  ]);
  return runTransaction(db, async tx => {
    const snap = await tx.get(ref);
    owner(uid);
    if (!active() || !snap.get(path('name'))) throw Error('session');
    const book = readBook(snap.get(path('spaceV1')));
    const count = goldCount(snap.get(path('spaceGoldV1')));
    const added = redeem(book.candies, Math.max(spentOn(book.yard.tune), book.yard.spent), count, expected);
    const wallet = snap.get(path(coinField));
    const got = coinsGot(wallet) + (added ? 1 : 0);
    const balance = coinsLeft({ ...wallet, got });
    if (added) {
      const log = appendCoin(snap.get(path(logField)), {
        kind: 'gift', ref: 'voyage/gold', delta: 1, left: balance,
      }, serverTimestamp());
      tx.update(ref, path('spaceGoldV1'), count + 1,
        new FieldPath('wordverseV1', id, coinField, 'got'), got, path(logField), log);
    }
    return { count: count + (added ? 1 : 0), balance, added };
  });
}

export async function openRideDesk(uid: string, child: string, active: () => boolean) {
  const check = () => {
    owner(uid);
    if (!active()) throw Error('session');
  };
  check();
  const { openDesk } = await import('./rideDesk');
  check();
  return openDesk(db, uid, child, check);
}
