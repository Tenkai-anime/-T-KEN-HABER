import { Link } from 'react-router-dom';
import type { Article } from '../../shared/types';
import { REGIONS, VERIFICATION_LABELS } from '../../shared/taxonomy';
import { useApp } from '../lib/ctx';
import { fmt, type Live } from '../lib/data';
import { t } from '../lib/i18n';

export const pick = (v: Article['title'], lang: keyof Article['title'], orig: string) => v[lang] ?? v.tr ?? v[orig as 'tr'] ?? Object.values(v)[0] ?? '';

export function Badge({ a }: { a: Article }) {
  const strong = a.verification === 'verified' || a.verification === 'primary' || a.verification === 'multi';
  return <span className={`text-[11px] rounded px-1.5 py-0.5 ring-1 ${strong ? 'ring-turq text-teal-700 dark:text-turq' : 'ring-gold text-amber-800 dark:text-gold'}`}>{VERIFICATION_LABELS[a.verification]}</span>;
}

export function Card({ a, big }: { a: Article; big?: boolean }) {
  const { lang } = useApp();
  return (
    <article className="card flex flex-col">
      {a.image ? (
        <figure className="relative">
          <img src={a.image.url} alt={a.image.alt} loading="lazy" referrerPolicy="no-referrer" className={`w-full object-cover ${big ? 'aspect-[16/8]' : 'aspect-video'}`} />
          <figcaption className="absolute bottom-0 right-0 bg-black/70 text-white text-[10px] px-1.5 py-0.5 max-w-full truncate">{a.image.caption.startsWith('Fotoğraf') ? 'Fotoğraf' : 'Temsili'} / {a.image.credit} · {a.image.license}</figcaption>
        </figure>
      ) : (
        <div aria-hidden="true" className={`grid place-items-center bg-gradient-to-br from-[#0b3a5c] to-navy text-turq/60 font-bold tracking-[0.3em] ${big ? 'aspect-[16/8] text-3xl' : 'aspect-video text-xl'}`}>ÖTÜKEN</div>
      )}
      <div className="p-4 flex flex-col gap-2">
        <div className="flex flex-wrap gap-2 items-center text-xs text-slate-500 dark:text-slate-400">
          <span className="font-semibold text-teal-700 dark:text-turq">{a.regions.map((r) => REGIONS.find((x) => x.id === r)?.name).filter(Boolean).join(' · ')}</span>
          <time dateTime={new Date(a.publishedAt).toISOString()}>{fmt(a.publishedAt)}</time>
        </div>
        <h3 className={big ? 'text-2xl md:text-4xl font-bold leading-tight' : 'text-lg font-bold leading-snug'}><Link className="hover:text-sky" to={`/haber/${a.slug}`}>{pick(a.title, lang, a.originalLang)}</Link></h3>
        <p className={`text-slate-600 dark:text-slate-300 ${big ? '' : 'text-sm line-clamp-3'}`}>{pick(a.summary, lang, a.originalLang)}</p>
        <div className="flex flex-wrap gap-2 items-center text-xs text-slate-500 dark:text-slate-400"><Badge a={a} /><span>{a.sources.map((s) => s.name).join(', ')}</span></div>
      </div>
    </article>
  );
}

export function Grid({ state, empty }: { state: Live<Article[]>; empty?: string }) {
  const { lang } = useApp();
  if (state.loading) return <p className="py-8 text-slate-500" role="status">Yükleniyor…</p>;
  if (state.error) return <p className="py-8 text-red-600" role="alert">Haberler alınamadı ({state.error}).</p>;
  if (!state.data.length) return <p className="card p-6 text-slate-500">{empty ?? t(lang, 'empty')}</p>;
  return <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{state.data.map((a) => <Card key={a.id} a={a} />)}</div>;
}
