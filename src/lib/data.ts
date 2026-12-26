import { collection, doc, limit, onSnapshot, orderBy, query, where, type QueryConstraint } from 'firebase/firestore';
import { useEffect, useState } from 'react';
import { db } from './firebase';
import type { Article, SystemStatus } from '../../shared/types';

export interface Live<T> { data: T; loading: boolean; error: string }

function useQuery<T>(path: string, key: string, make: () => QueryConstraint[]): Live<T[]> {
  const [s, set] = useState<Live<T[]>>({ data: [], loading: !!db, error: '' });
  useEffect(() => {
    if (!db || !key) return set({ data: [], loading: false, error: '' });
    set((x) => ({ ...x, loading: true }));
    return onSnapshot(query(collection(db, path), ...make()),
      (q) => set({ data: q.docs.map((d) => ({ ...(d.data() as any), id: d.id })), loading: false, error: '' }),
      (e) => set({ data: [], loading: false, error: e.code }));
  }, [path, key]);
  return s;
}
export const useCollection = useQuery;

export function useNews(opts: { region?: string; category?: string; max?: number } = {}) {
  const { region, category, max = 60 } = opts;
  return useQuery<Article>('articles', `${region}|${category}|${max}`, () => [
    where('status', '==', 'published'),
    ...(region ? [where('regions', 'array-contains', region)] : []),
    ...(category ? [where('category', '==', category)] : []),
    orderBy('publishedAt', 'desc'), limit(max),
  ]);
}

export function useDoc<T>(path: string): T | null {
  const [v, set] = useState<T | null>(null);
  useEffect(() => { if (!db || !path) return; return onSnapshot(doc(db, path), (d) => set((d.data() as T) ?? null), () => set(null)); }, [path]);
  return v;
}
export const useStatus = () => useDoc<SystemStatus>('system/status');
/** Sistem durmuşsa akış güncelmiş gibi gösterilmez. */
export const isStale = (s: SystemStatus | null, now = Date.now()) => !s?.lastSuccessAt || now - s.lastSuccessAt > Math.max(45, (s.intervalMin || 15) * 3) * 60_000;
export const fmt = (ms: number) => (ms ? new Intl.DateTimeFormat('tr-TR', { dateStyle: 'medium', timeStyle: 'short' }).format(ms) : '—');
