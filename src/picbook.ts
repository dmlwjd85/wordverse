import { accountAccess } from './access';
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
  getFirestore,
  runTransaction,
} from 'firebase/firestore/lite';
import {
  cleanName,
  combine,
  loginEmail,
  parseFamily,
  validId,
  validName,
  validPlanet,
  type Journal,
  type Profile,
} from './journal';

// Public web config and named Firebase app match PicBook. The shared Pages origin
// lets Firebase Auth restore its own session. Never read PicBook's local account cache.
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
export function observe(callback: (uid: string | null) => void) {
  return onAuthStateChanged(auth, (u) => callback(u?.uid ?? null));
}
export async function login(id: string, password: string) {
  const email = loginEmail(id);
  if (!email || !password) throw new Error('input');
  await signInWithEmailAndPassword(auth, email, password);
}
export const logout = () => signOut(auth);
function owner(uid: string) {
  if (!uid || uid !== auth.currentUser?.uid) throw new Error('session');
  return doc(db, 'users', uid);
}
export async function family(uid: string) {
  const [data, admin] = await Promise.all([
    getDoc(owner(uid)),
    getDoc(doc(db, 'admins', uid))
      .then((snapshot) => snapshot.exists())
      .catch(() => false),
  ]);
  owner(uid);
  if (!data.exists()) throw new Error('missing');
  // The admin collection is read-only to clients. Never grant access from
  // browser preview flags or writable fields on the family document.
  const access = accountAccess(admin, auth.currentUser?.metadata.creationTime);
  return { ...parseFamily(data.data()), access };
}
export function newId() {
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), (x) =>
    x.toString(16).padStart(2, '0'),
  ).join('');
}

// Update only the chosen child's nested fields. Re-read on contention so two
// devices never overwrite a sibling, the bookshelf, purchases or PicBook edits.
export function update(
  uid: string,
  id: string,
  change: { create: Profile; book: Journal } | { edit: Profile } | { book: Journal },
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
        const entry = { name, planet, createdAt: Date.now(), book: change.book };
        tx.update(parent, path(), entry);
        return { id, ...entry };
      }
      if (!child) throw new Error('missing');
      tx.update(parent, path('name'), name, path('planet'), planet);
      return { ...child, name, planet };
    }
    if (!child) throw new Error('missing');
    const book = combine(child.book, change.book);
    tx.update(parent, path('book'), book);
    return { ...child, book };
  });
}
