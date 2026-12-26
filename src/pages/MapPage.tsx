import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { REGIONS } from '../../shared/taxonomy';
import { esc } from '../lib/esc';
import { useNews } from '../lib/data';
import { pick } from '../components/News';
import { useApp } from '../lib/ctx';

export default function MapPage() {
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const layer = useRef<L.LayerGroup | null>(null);
  const go = useNavigate();
  const { lang } = useApp();
  const news = useNews({ max: 100 });
  useEffect(() => {
    map.current = L.map(el.current!, { scrollWheelZoom: false }).setView([44, 62], 3);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 12, attribution: '© OpenStreetMap katkıcıları' }).addTo(map.current);
    layer.current = L.layerGroup().addTo(map.current);
    return () => { map.current?.remove(); map.current = null; };
  }, []);
  useEffect(() => {
    layer.current?.clearLayers();
    for (const r of REGIONS) {
      const items = news.data.filter((a) => a.regions.includes(r.id));
      L.circleMarker([r.lat, r.lng], { radius: 8 + Math.min(18, Math.sqrt(items.length) * 4), color: r.id === 'dogu-turkistan' ? '#52B9E8' : '#18C7C9', weight: 2, fillOpacity: 0.45 })
        .bindTooltip(`<b>${esc(r.name)}</b><br>${items.length} güncel haber<br>${esc(r.cities.join(', '))}${items[0] ? `<br><i>${esc(pick(items[0].title, lang, items[0].originalLang))}</i>` : ''}`)
        .on('click', () => go(`/bolge/${r.id}`)).addTo(layer.current!);
    }
  }, [news.data, lang]);
  return (
    <>
      <h1 className="text-3xl font-bold mb-3">Türk Dünyası Haritası</h1>
      <div ref={el} className="h-[32rem] rounded-lg z-0" dir="ltr" role="application" aria-label="Haber yoğunluğu haritası" />
      <p className="text-xs text-slate-500 my-2">Daire büyüklüğü son 100 haber içindeki yoğunluğu gösterir. Harita altlığındaki sınırlar OpenStreetMap’e aittir.</p>
      <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">{REGIONS.map((r) => <li key={r.id}><Link to={`/bolge/${r.id}`} className="card block p-3 text-sm hover:ring-turq"><b>{r.name}</b><span className="block text-xs text-slate-500">{r.status}</span></Link></li>)}</ul>
    </>
  );
}
