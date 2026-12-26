import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { ALL_CATEGORIES, REGIONS } from '../../shared/taxonomy';
import { useApp } from '../lib/ctx';
import { fmt, isStale, useNews, useStatus } from '../lib/data';
import { LANGS, t } from '../lib/i18n';
import { configured } from '../lib/firebase';
import { pick } from './News';

/** Sayfa açıkken yeni yayınları bildirir. Uygulama kapalıyken push bildirimi yoktur. */
function Notifier() {
  const { profile, lang } = useApp();
  const news = useNews({ max: 10 });
  const seen = useRef<Set<string> | null>(null);
  const [toast, setToast] = useState<{ slug: string; title: string } | null>(null);
  useEffect(() => {
    if (news.loading) return;
    if (seen.current) {
      const a = news.data.find((x) => !seen.current!.has(x.id));
      if (a) {
        const title = pick(a.title, lang, a.originalLang);
        setToast({ slug: a.slug, title });
        const followed = a.regions.some((r) => profile.regions.includes(r)) || profile.categories.includes(a.category);
        if (profile.notify && followed && 'Notification' in window && Notification.permission === 'granted') new Notification('ÖTÜKEN', { body: title });
      }
    }
    seen.current = new Set(news.data.map((a) => a.id));
  }, [news.data, news.loading]);
  if (!toast) return null;
  return <div role="status" className="fixed bottom-4 right-4 left-4 sm:left-auto sm:max-w-sm card p-3 shadow-xl z-[1000] text-sm"><b className="text-turq">Yeni haber: </b><Link to={`/haber/${toast.slug}`} onClick={() => setToast(null)}>{toast.title}</Link><button className="ml-2 cursor-pointer" aria-label="Kapat" onClick={() => setToast(null)}>✕</button></div>;
}

export function Layout({ children }: { children: ReactNode }) {
  const { lang, setLang, dark, toggle, isAdmin } = useApp();
  const [open, setOpen] = useState(false);
  const status = useStatus();
  const news = useNews({ max: 10 });
  const flash = news.data.filter((a) => a.breaking).concat(news.data.filter((a) => !a.breaking)).slice(0, 8);
  const nav = [['/', t(lang, 'home')], ['/canli', t(lang, 'live')], ['/harita', t(lang, 'map')], ['/tarih', t(lang, 'history')], ['/ara', t(lang, 'search')], ['/hesap', t(lang, 'account')], ...(isAdmin ? [['/yonetim', 'Yönetim']] : [])];
  return (
    <div className="min-h-screen flex flex-col">
      <header className="bg-navy text-white border-b border-gold/40">
        <div className="max-w-7xl mx-auto px-4 py-3 flex items-center gap-2 sm:gap-4">
          <Link to="/" className="flex items-center gap-3" onClick={() => setOpen(false)}>
            <img src="/logo.svg" alt="" width="44" height="44" />
            <span><span className="block font-display text-xl sm:text-2xl font-bold tracking-[0.15em]">ÖTÜKEN</span><span className="hidden sm:block text-[11px] text-gold">Türk Dünyasının Gündemi</span></span>
          </Link>
          <div className="ms-auto flex items-center gap-2">
            <select aria-label="Dil" value={lang} onChange={(e) => setLang(e.target.value as typeof lang)} className="bg-night text-xs sm:text-sm rounded px-1 sm:px-2 py-1 w-20 sm:w-auto">{LANGS.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}</select>
            <button className="rounded px-2 py-1 bg-night cursor-pointer" onClick={toggle} aria-label="Görünümü değiştir">{dark ? '☀' : '☾'}</button>
            <button className="lg:hidden rounded px-3 py-1 bg-night cursor-pointer" onClick={() => setOpen(!open)} aria-expanded={open} aria-label="Menü">☰</button>
          </div>
        </div>
        <div className={`${open ? 'block' : 'hidden'} lg:block`}>
          <nav className="max-w-7xl mx-auto px-4 pb-2 flex flex-col lg:flex-row lg:gap-6 gap-2 text-sm font-semibold" aria-label="Ana menü">
            {nav.map(([to, name]) => <NavLink key={to} to={to} end={to === '/'} onClick={() => setOpen(false)} className={({ isActive }) => (isActive ? 'text-turq' : 'hover:text-sky')}>{name}</NavLink>)}
          </nav>
          <nav className="bg-night" aria-label="Ülke ve bölgeler">
            <div className="max-w-7xl mx-auto px-4 py-2 flex flex-wrap gap-x-4 gap-y-1 text-xs">
              {REGIONS.map((r) => <NavLink key={r.id} to={`/bolge/${r.id}`} onClick={() => setOpen(false)} className={({ isActive }) => (isActive ? 'text-turq' : r.id === 'dogu-turkistan' ? 'text-sky font-bold' : 'text-slate-300 hover:text-white')}>{r.name}</NavLink>)}
            </div>
          </nav>
        </div>
      </header>

      {flash.length > 0 && (
        <div className="bg-turq text-navy flex items-center text-sm overflow-hidden" dir="ltr">
          <b className="bg-gold px-3 py-2 z-10 shrink-0">{t(lang, 'breaking')}</b>
          <div className="overflow-hidden flex-1"><div className="ticker flex">{[0, 1].map((n) => <div key={n} className="flex" aria-hidden={n === 1}>{flash.map((a) => <Link tabIndex={n ? -1 : 0} key={a.id} to={`/haber/${a.slug}`} className="px-5 whitespace-nowrap font-medium">● {pick(a.title, lang, a.originalLang)}</Link>)}</div>)}</div></div>
        </div>
      )}

      <main className="max-w-7xl w-full mx-auto px-4 py-6 flex-1">
        {!configured && <p role="alert" className="card p-4 mb-4 border-l-4 border-gold text-sm">Firebase yapılandırılmamış: haber verisi yok. <code>.env</code> dosyasını <code>.env.example</code> örneğine göre doldurun.</p>}
        {configured && <p className={`text-xs mb-4 ${isStale(status) ? 'text-amber-700 dark:text-gold font-semibold' : 'text-slate-500'}`}>{t(lang, 'lastScan')}: {fmt(status?.lastSuccessAt ?? 0)}{isStale(status) && ` — ${t(lang, 'stale')}`}</p>}
        {children}
      </main>

      <footer className="bg-navy text-slate-300 text-sm mt-12">
        <div className="max-w-7xl mx-auto px-4 py-8 grid gap-6 md:grid-cols-3">
          <div><p className="font-display text-xl text-white tracking-widest">ÖTÜKEN</p><p className="text-gold">Geçmişten Geleceğe, Her Gelişmeden Haberdar.</p></div>
          <div className="flex flex-wrap gap-x-3 gap-y-1 content-start">{ALL_CATEGORIES.map((c) => <Link key={c.id} to={`/kategori/${c.id}`} className="hover:text-turq">{c.name}</Link>)}</div>
          <div className="flex flex-col gap-1"><Link to="/hakkinda">Yayın ilkeleri, gizlilik ve iletişim</Link><a href="/rss.xml">RSS</a><a href="/sitemap.xml">Site haritası</a></div>
        </div>
      </footer>
      <Notifier />
    </div>
  );
}
