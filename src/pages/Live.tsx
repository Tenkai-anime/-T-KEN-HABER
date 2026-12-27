import { useState } from 'react';
import { useCollection, fmt } from '../lib/data';
import { safeUrl } from '../../shared/text';

export interface Video { id: string; title: string; youtubeId: string; type: string; publisher: string; region: string; isLive: boolean; available?: boolean; checkedAt?: number; createdAt: number }
export const VIDEO_TYPES = ['Canlı haber yayını', 'Resmî televizyon yayını', 'Basın toplantısı', 'Röportaj', 'Belgesel', 'Haber videosu', 'Kültür videosu', 'Arşiv'];

function Player({ v }: { v: Video }) {
  const [on, setOn] = useState(false);
  const watch = `https://www.youtube.com/watch?v=${encodeURIComponent(v.youtubeId)}`;
  return (
    <div className="card">
      {v.available === false ? <p className="aspect-video grid place-items-center p-4 text-center text-sm">Kaynak şu anda oynatılamıyor (son kontrol: {fmt(v.checkedAt ?? 0)}).</p>
        : on ? <iframe className="w-full aspect-video" src={`https://www.youtube-nocookie.com/embed/${encodeURIComponent(v.youtubeId)}?autoplay=1`} title={v.title} allow="autoplay; encrypted-media; picture-in-picture" allowFullScreen />
        : <button className="w-full aspect-video bg-night text-white text-4xl cursor-pointer hover:text-turq" onClick={() => setOn(true)} aria-label={`${v.title} videosunu oynat`}>▶</button>}
      <div className="p-3 text-sm">{v.isLive && <span className="bg-red-600 text-white rounded px-1.5 text-xs me-2">CANLI</span>}<b>{v.title}</b><p className="text-slate-500 text-xs">{v.type} · {v.publisher} · <a className="underline" href={safeUrl(watch)} target="_blank" rel="noopener noreferrer">YouTube’da aç</a></p></div>
    </div>
  );
}

export function useVideos() { return useCollection<Video>('videos', 'all', () => []); }

export function VideoStrip({ region }: { region?: string }) {
  const v = useVideos();
  const list = v.data.filter((x) => !region || x.region === region).sort((a, b) => Number(b.isLive) - Number(a.isLive) || b.createdAt - a.createdAt).slice(0, 3);
  if (!list.length) return <p className="card p-6 text-slate-500">Şu anda yayında video yok.</p>;
  return <div className="grid gap-4 sm:grid-cols-3">{list.map((x) => <Player key={x.id} v={x} />)}</div>;
}

export default function LivePage() {
  const v = useVideos();
  const [type, setType] = useState('');
  const list = v.data.filter((x) => !type || x.type === type).sort((a, b) => Number(b.isLive) - Number(a.isLive) || b.createdAt - a.createdAt);
  return (
    <>
      <h1 className="text-3xl font-bold mb-4">Canlı Yayın ve Medya Merkezi</h1>
      <div className="flex flex-wrap gap-2 mb-4">{['', ...VIDEO_TYPES].map((x) => <button key={x} className={`btn-ghost ${type === x ? '!ring-turq' : ''}`} onClick={() => setType(x)}>{x || 'Tümü'}</button>)}</div>
      {!list.length ? <p className="card p-6 text-slate-500">Bu bölümde yayıncının gömme izni verdiği bir video henüz eklenmedi.</p> : <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{list.map((x) => <Player key={x.id} v={x} />)}</div>}
    </>
  );
}
