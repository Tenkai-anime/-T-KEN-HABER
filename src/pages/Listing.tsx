import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { ALL_CATEGORIES, EAST_TURKISTAN_TOPICS, REGIONS } from '../../shared/taxonomy';
import { hasWord, lower } from '../../shared/text';
import { Grid } from '../components/News';
import { useNews } from '../lib/data';
import { VideoStrip } from './Live';
import { NotFound } from './Static';

const TABS = [['', 'Tümü'], ['son-dakika', 'Son dakika'], ['diplomasi', 'Siyaset ve diplomasi'], ['ekonomi', 'Ekonomi'], ['kultur', 'Kültür ve sanat'], ['insan-haklari', 'İnsan hakları'], ['egitim', 'Eğitim'], ['teknoloji', 'Teknoloji'], ['spor', 'Spor'], ['tarih', 'Tarih'], ['foto', 'Fotoğraf galerisi'], ['video', 'Video haberler'], ['aciklama', 'Uluslararası açıklamalar']];

export function RegionPage() {
  const { id = '' } = useParams();
  const region = REGIONS.find((r) => r.id === id);
  const [tab, setTab] = useState('');
  const [topic, setTopic] = useState('son');
  const state = useNews({ region: id, max: 60 });
  if (!region) return <NotFound />;
  const east = id === 'dogu-turkistan';
  const words = EAST_TURKISTAN_TOPICS.find((x) => x.id === topic)!.keywords;
  const now = Date.now();
  const data = state.data.filter((a) => {
    if (east && words.length && !words.some((w) => hasWord(` ${Object.values(a.title).join(' ')} ${Object.values(a.summary).join(' ')} ${a.sources.map((s) => s.title).join(' ')} `, w.trim()))) return false;
    if (!tab) return true;
    if (tab === 'son-dakika') return a.breaking || now - a.publishedAt < 6 * 3600_000;
    if (tab === 'foto') return !!a.image;
    if (tab === 'aciklama') return a.sources.some((s) => s.official || ['un', 'hrw'].includes(s.group));
    return a.category === tab;
  });
  return (
    <>
      <h1 className="text-3xl font-bold">{region.name}{east && ' Özel Haber Merkezi'}</h1>
      <p className="text-sm text-slate-500 mb-4">{region.status}</p>
      {east && <div className="flex flex-wrap gap-2 mb-3" role="group" aria-label="Özel konular">{EAST_TURKISTAN_TOPICS.map((x) => <button key={x.id} className={`btn-ghost ${topic === x.id ? '!ring-gold text-gold' : ''}`} aria-pressed={topic === x.id} onClick={() => setTopic(x.id)}>{x.name}</button>)}</div>}
      <div className="flex flex-wrap gap-2 mb-5" role="group" aria-label="Bölümler">{TABS.map(([k, n]) => <button key={k} className={`btn-ghost ${tab === k ? '!ring-turq bg-turq/10' : ''}`} aria-pressed={tab === k} onClick={() => setTab(k)}>{n}</button>)}</div>
      {tab === 'video' ? <VideoStrip region={id} /> : <Grid state={{ ...state, data }} />}
    </>
  );
}

export function CategoryPage() {
  const { id = '' } = useParams();
  const cat = ALL_CATEGORIES.find((c) => c.id === id);
  const state = useNews({ category: id, max: 45 });
  if (!cat) return <NotFound />;
  return <><h1 className="text-3xl font-bold mb-5">{cat.name}</h1><Grid state={state} /></>;
}

export function SearchPage() {
  const [q, setQ] = useState('');
  const state = useNews({ max: 200 });
  const data = q.trim().length < 2 ? [] : state.data.filter((a) => lower(`${Object.values(a.title).join(' ')} ${Object.values(a.summary).join(' ')}`).includes(lower(q.trim())));
  return (
    <>
      <h1 className="text-3xl font-bold mb-3">Haber ara</h1>
      <input className="input max-w-lg mb-2" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="En az 2 harf" aria-label="Arama" />
      <p className="text-xs text-slate-500 mb-4">Arama son 200 haber içinde yapılır.</p>
      {q.trim().length >= 2 && <Grid state={{ ...state, data }} empty="Eşleşen haber bulunamadı." />}
    </>
  );
}
