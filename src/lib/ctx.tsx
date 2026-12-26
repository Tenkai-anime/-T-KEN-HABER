import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { onIdTokenChanged, type User } from 'firebase/auth';
import { doc, onSnapshot } from 'firebase/firestore';
import { auth, db } from './firebase';
import type { Lang } from '../../shared/types';

export interface Profile { saved: string[]; regions: string[]; categories: string[]; notify: boolean }
const EMPTY: Profile = { saved: [], regions: [], categories: [], notify: false };
const read = (k: string, d: string) => { try { return localStorage.getItem(k) ?? d; } catch { return d; } };
const write = (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* depolama kapalı */ } };

const Ctx = createContext<{ lang: Lang; setLang: (l: Lang) => void; dark: boolean; toggle: () => void; user: User | null; isAdmin: boolean; profile: Profile }>(null!);
export const useApp = () => useContext(Ctx);

export function AppProvider({ children }: { children: ReactNode }) {
  const fromPath = location.pathname.match(/^\/(en|az|ug|kk|ky|uz|tk)\//)?.[1] as Lang | undefined;
  const [lang, setLang] = useState<Lang>(fromPath ?? (read('lang', 'tr') as Lang));
  const [dark, setDark] = useState(read('theme', 'dark') === 'dark');
  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setAdmin] = useState(false);
  const [profile, setProfile] = useState<Profile>(EMPTY);
  useEffect(() => { document.documentElement.classList.toggle('dark', dark); write('theme', dark ? 'dark' : 'light'); }, [dark]);
  useEffect(() => { document.documentElement.lang = lang; document.documentElement.dir = lang === 'ug' ? 'rtl' : 'ltr'; write('lang', lang); }, [lang]);
  useEffect(() => auth ? onIdTokenChanged(auth, async (u) => { setUser(u); setAdmin(!!u && (await u.getIdTokenResult()).claims.admin === true); }) : undefined, []);
  useEffect(() => {
    if (!db || !user) return setProfile(EMPTY);
    return onSnapshot(doc(db, 'users', user.uid), (d) => setProfile({ ...EMPTY, ...(d.data() as Partial<Profile>) }), () => setProfile(EMPTY));
  }, [user]);
  return <Ctx.Provider value={{ lang, setLang, dark, toggle: () => setDark((d) => !d), user, isAdmin, profile }}>{children}</Ctx.Provider>;
}
