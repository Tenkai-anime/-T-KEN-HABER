import type { Firestore } from 'firebase-admin/firestore';
import type { Article, SystemStatus } from '../shared/types';
import { customSource } from './sources';
import type { Feeds, Index, RunError, Store } from './store';

export class FirestoreStore implements Store {
  constructor(private db: Firestore) {}
  async loadIndex(): Promise<Index> {
    const [s, r] = await this.db.getAll(this.db.doc('system/seen'), this.db.doc('system/recent'));
    return { seen: s.data()?.ids ?? {}, recent: r.data()?.items ?? [] };
  }
  async saveIndex(i: Index) {
    const batch = this.db.batch();
    batch.set(this.db.doc('system/seen'), { ids: i.seen });
    batch.set(this.db.doc('system/recent'), { items: i.recent });
    await batch.commit();
  }
  async create(a: Article) { await this.db.doc(`articles/${a.id}`).set(a); }
  /** İşlem (transaction): tarama sırasında yapılan editör değişikliği ezilmez. */
  async update(id: string, mutate: (a: Article) => void) {
    const ref = this.db.doc(`articles/${id}`);
    await this.db.runTransaction(async (t) => {
      const snap = await t.get(ref);
      if (!snap.exists) return;
      const a = snap.data() as Article;
      mutate(a);
      t.set(ref, a);
    });
  }
  async sourceConfig() {
    const q = await this.db.collection('sources').get();
    const disabled = new Set(q.docs.filter((d) => d.data().enabled === false).map((d) => d.id));
    const custom = q.docs.filter((d) => d.data().url).map((d) => customSource(d.id, d.data()));
    return { disabled, custom };
  }
  async status() { return ((await this.db.doc('system/status').get()).data() ?? {}) as Partial<SystemStatus>; }
  async writeRun(s: Partial<SystemStatus>, errors: RunError[], feeds: Feeds) {
    const batch = this.db.batch();
    batch.set(this.db.doc('system/status'), s, { merge: true });
    batch.set(this.db.doc('system/feeds'), { at: Date.now(), feeds }, { merge: true });
    batch.set(this.db.collection('runs').doc(), { at: Date.now(), ...s, errors: errors.slice(0, 30) });
    await batch.commit();
  }
}
