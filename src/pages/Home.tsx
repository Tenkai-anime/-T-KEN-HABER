import { Link } from 'react-router-dom';
import { Card, Grid, pick } from '../components/News';
import { fmt, useNews } from '../lib/data';
import { useApp } from '../lib/ctx';
import { t } from '../lib/i18n';
import { VideoStrip, useVideos } from './Live';
import { REGIONS } from '../../shared/taxonomy';
import { HISTORY } from '../lib/history';

const STATES = ['turkiye', 'azerbaycan', 'kazakistan', 'kirgizistan', 'ozbekistan', 'turkmenistan'];

export default function Home() {
  const { lang } = useApp();
  const all = useNews({ max: 60 });
  const east = useNews({ region: 'dogu-turkistan', max: 6 });
  const list = all.data;
  const videos = useVideos();
  const lead = list.find((a) => a.breaking) ?? list.find((a) => a.image) ?? list[0];
  const sub = (data: typeof list) => ({ ...all, data });
  const popular = [...list].filter((a) => a.sourceCount > 1).sort((a, b) => b.sourceCount - a.sourceCount).slice(0, 3);
  // Boş bölüm başlığı gösterilmez.
  const section = (title: string, data: typeof list) => data.length > 0 && <><h2 className="sec">{title}</h2><Grid state={sub(data)} /></>;
  return (
    <>
      <h1 className="sr-only">ÖTÜKEN — Türk Dünyasının Gündemi</h1>
      {!lead ? <Grid state={all} /> : (
        <div className="grid gap-4 lg:grid-cols-3">
          <div className="lg:col-span-2"><Card a={lead} big /></div>
          <aside className="card p-4" aria-label={t(lang, 'latest')}>
            <h2 className="font-bold mb-3 flex items-center gap-2"><span className="size-2 rounded-full bg-turq animate-pulse" />{t(lang, 'latest')}</h2>
            <ol className="divide-y divide-slate-200 dark:divide-white/10 max-h-[30rem] overflow-y-auto">
              {list.slice(0, 15).map((a) => <li key={a.id} className="py-2 text-sm"><time className="text-xs text-gold block">{fmt(a.publishedAt)}</time><Link to={`/haber/${a.slug}`} className="hover:text-sky">{pick(a.title, lang, a.originalLang)}</Link></li>)}
            </ol>
          </aside>
        </div>
      )}

      <section className="mt-10 rounded-xl bg-gradient-to-br from-[#0b3a5c] to-navy text-white p-5 ring-1 ring-sky/40">
        <div className="flex items-baseline justify-between gap-3 flex-wrap mb-4"><h2 className="text-2xl font-bold">{t(lang, 'east')}</h2><Link to="/bolge/dogu-turkistan" className="text-turq text-sm">Özel haber merkezi →</Link></div>
        <div className="text-slate-900 dark:text-slate-100"><Grid state={east} empty="Onaylanmış Doğu Türkistan haberi henüz yok. Bu bölümdeki haberler editör onayından sonra yayımlanır." /></div>
      </section>

      <nav aria-label="Bölgeler" className="mt-8 grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3">
        {REGIONS.map((r) => {
          const img = list.find((a) => a.image && a.regions.includes(r.id))?.image;
          return (
            <Link key={r.id} to={`/bolge/${r.id}`} className="card relative grid place-items-end h-24 p-2 bg-gradient-to-br from-[#0b3a5c] to-navy text-white hover:ring-turq">
              {img && <img src={img.url} alt="" loading="lazy" referrerPolicy="no-referrer" title={`${img.credit} · ${img.license}`} className="absolute inset-0 size-full object-cover opacity-50" />}
              <span className="relative font-bold text-sm text-center drop-shadow">{r.name}</span>
            </Link>
          );
        })}
      </nav>

      {section(t(lang, 'states'), list.filter((a) => a.regions.some((r) => STATES.includes(r))).slice(0, 12))}
      {list.length > 15 && section(t(lang, 'latest'), list.slice(15, 36))}
      {videos.data.length > 0 && <><h2 className="sec">{t(lang, 'live')}</h2><VideoStrip /></>}
      <h2 className="sec">{t(lang, 'history')}</h2>
      <div className="grid gap-4 sm:grid-cols-3">{HISTORY.slice(0, 3).map((h) => <Link key={h.id} to={`/tarih#${h.id}`} className="card p-4 hover:ring-gold"><span className="text-gold text-xs">{h.period}</span><h3 className="font-bold text-lg">{h.name}</h3></Link>)}</div>
      {section(t(lang, 'world'), list.filter((a) => a.category === 'diplomasi' || a.category === 'dunya').slice(0, 6))}
      {section(t(lang, 'mostSourced'), popular)}
    </>
  );
}
