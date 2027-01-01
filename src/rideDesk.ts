import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  increment,
  serverTimestamp,
  startAfter,
  writeBatch,
  type Firestore,
  type QueryDocumentSnapshot,
} from 'firebase/firestore/lite';
import type { Ride, RideDesk, RideList } from './voyage/rideTicket';

// Scoped to one authenticated family and active child. Only opened by the gallery.
export function openDesk(db: Firestore, uid: string, child: string, check: () => void): RideDesk {
  const rides = collection(db, 'spaceRidesV1');
  const shelves = collection(db, 'users', uid, 'spaceSlotsV1');
  const authors = collection(db, 'spaceAuthorsV1');
  const votes = collection(db, 'users', uid, 'spaceHeartsV1');
  async function page(popular: boolean, cursor?: QueryDocumentSnapshot): Promise<RideList> {
    check();
    const snap = await getDocs(
      query(rides, orderBy(popular ? 'likes' : 'at', 'desc'), ...(cursor ? [startAfter(cursor)] : []), limit(12)),
    );
    check();
    const rows = snap.docs.map((d) => ({ ...d.data(), id: d.id }) as Ride);
    return { rows, next: rows.length < 12 ? undefined : () => page(popular, snap.docs.at(-1)) };
  }
  return {
    list: page,
    async shelves() {
      check();
      const result = await getDocs(shelves);
      check();
      return result.docs.map((d) => ({
        id: d.get('ride') as string,
        child: d.id.slice(0, -1),
        slot: Number(d.id.slice(-1)),
      }));
    },
    mine: (shelf) => shelf.child === child,
    async get(id) {
      check();
      const row = await getDoc(doc(rides, id));
      check();
      return row.exists() ? ({ ...row.data(), id } as Ride) : null;
    },
    async post(slot, ticket) {
      check();
      const ref = doc(rides);
      const batch = writeBatch(db);
      batch.set(ref, { plot: ticket.plot, stops: ticket.stops, at: serverTimestamp(), likes: 0 });
      batch.set(doc(authors, ref.id), { uid, child, slot: String(slot) });
      batch.set(doc(shelves, child + slot), { ride: ref.id });
      await batch.commit();
      check();
      return ref.id;
    },
    async remove({ id, slot, child: owner }) {
      check();
      if (child !== owner) throw Error('session');
      const batch = writeBatch(db);
      batch.delete(doc(rides, id));
      batch.delete(doc(shelves, child + slot));
      batch.set(doc(authors, id), { retired: true });
      await batch.commit();
      check();
    },
    async hasHeart(id) {
      check();
      const voted = await getDoc(doc(votes, id));
      check();
      return voted.exists();
    },
    async heart(id, wanted) {
      check();
      const ride = doc(rides, id),
        vote = doc(votes, id);
      // The server increments the latest value, even if other families are
      // voting. Rules require a corresponding receipt to appear/disappear.
      let conflict: unknown;
      for (let attempt = 0; attempt < 3; attempt++) {
        check();
        const batch = writeBatch(db);
        if (wanted) batch.set(vote, { at: serverTimestamp() });
        else batch.delete(vote);
        batch.update(ride, { likes: increment(wanted ? 1 : -1) });
        try {
          await batch.commit();
          break;
        } catch (error) {
          if ((error as { code?: string }).code === 'aborted' && attempt < 2) {
            await new Promise((resolve) => setTimeout(resolve, 100 * 2 ** attempt + Math.random() * 130));
            continue;
          }
          // A second tab may already have committed the same intent.
          // Only acknowledge it when the private receipt confirms that.
          conflict = error;
        }
      }
      check();
      const row = await getDoc(ride);
      if (!row.exists()) throw Error('gone');
      check();
      if (conflict && (await getDoc(vote)).exists() !== wanted) throw conflict;
      check();
      return { likes: Number(row.get('likes')), liked: wanted };
    },
  };
}
