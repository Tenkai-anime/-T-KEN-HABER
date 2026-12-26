import { addDoc, collection, deleteDoc, doc, limit, orderBy, setDoc, updateDoc, where, writeBatch } from 'firebase/firestore';
import { useState, type FormEvent } from 'react';
import type { Article, SystemStatus, Verification } from '../../shared/types';
import { ALL_CATEGORIES, REGIONS, VERIFICATION_LABELS } from '../../shared/taxonomy';
import { safeUrl, slugify } from '../../shared/text';
import { SOURCES } from '../../automation/sources';
import { db } from '../lib/firebase';
import { useApp } from '../lib/ctx';
import { fmt, isStale, useCollection, useDoc, useStatus } from '../lib/data';
import { VIDEO_TYPES, type Video } from './Live';

function useAct() {
  const { user } = useApp();
  const [msg, setMsg] = useState('');
  const audit = (action: string, target: string) => addDoc(collection(db!, 'audit'), { at: Date.now(), by: user!.uid, action, target });
  const act = async (fn: () => Promise<unknown>, action: string, target: string) => { try { await fn(); await audit(action, target); setMsg(`${action} ✓`); } catch (e) { setMsg(`${action} başarısız: ${(e as Error).message}`); } };
  return { act, msg, user: user! };
}

function Editor({ a, onDone }: { a: Article; onDone: () => void }) {
  const { act, msg, user } = useAct();
  const [f, set] = useState({ title: a.title.tr ?? '', summary: a.summary.tr ?? '', verification: a.verification as Verification, category: a.category, regions: a.regions, breaking: a.breaking, publishAt: '', note: '', img: a.image ?? { url: '', credit: '', source: '', license: '', licenseUrl: '', alt: '', caption: '' } });
  const save = (status: Article['status']) => {
    const { img } = f;
    if (status === 'published') {
      if (!f.title.trim() || !f.summary.trim()) return alert('Yayın için Türkçe başlık ve özet zorunlu.');
      if (f.verification === 'needs_review') return alert('Yayınlamadan önce doğrulama durumunu seçin.');
      if (img.url && !(safeUrl(img.url) && img.credit && safeUrl(img.source) && img.license && img.alt && img.caption)) return alert('Görsel için kredi, kaynak, lisans, alt metin ve açıklama zorunlu.');
    }
    const at = Date.now();
    const scheduled = f.publishAt ? new Date(f.publishAt).getTime() : 0;
    const changedTr = f.title !== (a.title.tr ?? '') || f.summary !== (a.summary.tr ?? '');
    act(async () => {
      await updateDoc(doc(db!, 'articles', a.id), {
        // Türkçe metin değiştiyse eski çeviriler artık anlamı yansıtmayabilir.
        title: changedTr ? { tr: f.title.trim() } : a.title, summary: changedTr ? { tr: f.summary.trim() } : a.summary,
        slug: a.status === 'published' ? a.slug : `${slugify(f.title)}-${a.id.slice(0, 6)}`,
        verification: f.verification, category: f.category, regions: f.regions, breaking: f.breaking, image: img.url ? img : null,
        status: status === 'published' && scheduled > at ? 'pending' : status, scheduledAt: scheduled > at && status === 'published' ? scheduled : 0, updatedAt: at, approvedAt: status === 'published' && !(scheduled > at) && a.status !== 'published' ? at : 0,
        history: [...a.history, { at, by: user.uid.slice(0, 6), note: f.note || (status === 'published' ? 'Editör onayıyla yayımlandı' : status === 'rejected' ? 'Reddedildi' : 'Düzenlendi') }],
      });
      onDone();
    }, `haber ${status}`, a.id);
  };
  const imgField = (k: keyof typeof f.img, label: string) => <label className="text-xs">{label}<input className="input" value={f.img[k]} onChange={(e) => set({ ...f, img: { ...f.img, [k]: e.target.value } })} /></label>;
  return (
    <div className="card p-4 space-y-3">
      <p className="text-xs text-gold">İnceleme nedenleri: {a.reasons.join(', ') || '—'}</p>
      {a.sources.map((s) => <p key={s.url} className="text-sm"><a className="underline text-turq" href={safeUrl(s.url)} target="_blank" rel="noopener noreferrer">{s.name}</a>: {s.title}</p>)}
      <label className="block text-sm">Başlık (TR)<input className="input" maxLength={200} value={f.title} onChange={(e) => set({ ...f, title: e.target.value })} /></label>
      <label className="block text-sm">Özet (TR)<textarea className="input" rows={5} maxLength={2000} value={f.summary} onChange={(e) => set({ ...f, summary: e.target.value })} /></label>
      <div className="grid sm:grid-cols-2 gap-2">
        <label className="text-sm">Doğrulama<select className="input" value={f.verification} onChange={(e) => set({ ...f, verification: e.target.value as Verification })}>{Object.entries(VERIFICATION_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
        <label className="text-sm">Kategori<select className="input" value={f.category} onChange={(e) => set({ ...f, category: e.target.value })}>{ALL_CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
      </div>
      <fieldset className="flex flex-wrap gap-2 text-xs"><legend>Ülke/bölge</legend>{REGIONS.map((r) => <label key={r.id}><input type="checkbox" checked={f.regions.includes(r.id)} onChange={(e) => set({ ...f, regions: e.target.checked ? [...f.regions, r.id] : f.regions.filter((x) => x !== r.id) })} /> {r.name}</label>)}</fieldset>
      <details><summary className="cursor-pointer text-sm">Görsel (izinli/lisanslı bağlantı)</summary><div className="grid sm:grid-cols-2 gap-2 mt-2">{imgField('url', 'Görsel adresi')}{imgField('credit', 'Fotoğraf kredisi')}{imgField('source', 'Kaynak sayfası')}{imgField('license', 'Lisans')}{imgField('licenseUrl', 'Lisans adresi')}{imgField('alt', 'Alt metin')}{imgField('caption', 'Açıklama')}</div></details>
      <div className="grid sm:grid-cols-2 gap-2"><label className="text-sm">İleri tarihli yayın (isteğe bağlı)<input type="datetime-local" className="input" value={f.publishAt} onChange={(e) => set({ ...f, publishAt: e.target.value })} /></label><label className="text-sm">Güncelleme notu (herkese görünür)<input className="input" maxLength={200} value={f.note} onChange={(e) => set({ ...f, note: e.target.value })} /></label></div>
      <label className="text-sm"><input type="checkbox" checked={f.breaking} onChange={(e) => set({ ...f, breaking: e.target.checked })} /> Son dakika</label>
      <div className="flex flex-wrap gap-2"><button className="btn" onClick={() => save('published')}>Onayla ve yayınla</button><button className="btn-ghost" onClick={() => save('pending')}>Taslak kaydet</button><button className="btn-ghost !ring-red-500" onClick={() => save('rejected')}>Reddet</button><button className="btn-ghost" onClick={onDone}>Kapat</button></div>
      <p role="status" className="text-sm">{msg}</p>
    </div>
  );
}

function Articles({ status }: { status: Article['status'] }) {
  const list = useCollection<Article>('articles', status, () => [where('status', '==', status), orderBy('publishedAt', 'desc'), limit(50)]);
  const [open, setOpen] = useState('');
  if (list.error) return <p role="alert">{list.error}</p>;
  return <div className="space-y-2">{!list.data.length && <p>Kayıt yok.</p>}{list.data.map((a: Article & { scheduledAt?: number }) => open === a.id ? <Editor key={a.id} a={a} onDone={() => setOpen('')} /> : <button key={a.id} onClick={() => setOpen(a.id)} className="card p-3 w-full text-start text-sm cursor-pointer hover:ring-turq"><b>{a.title.tr ?? a.sources[0]?.title}</b><span className="block text-xs text-slate-500">{fmt(a.publishedAt)} · {a.sources.map((s) => s.name).join(', ')} {a.sensitive && '· ⚠ hassas'} {a.scheduledAt ? `· ⏱ ${fmt(a.scheduledAt)}` : ''}</span></button>)}</div>;
}

function NewArticle() {
  const { act, msg, user } = useAct();
  const [f, set] = useState({ title: '', category: 'gundem', region: 'turkiye', name: '', url: '' });
  const original = ['analiz', 'ozel-dosya', 'roportaj', 'belgesel'].includes(f.category);
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!original && !(f.name && safeUrl(f.url))) return alert('Haber için kaynak adı ve bağlantısı zorunlu.');
    const id = doc(collection(db!, 'articles')).id, at = Date.now();
    const sources = safeUrl(f.url) ? [{ id: 'editor', name: f.name || 'Kaynak', group: 'editor', url: safeUrl(f.url), title: f.title, publishedAt: at, official: false }] : [];
    act(() => setDoc(doc(db!, 'articles', id), {
      id, slug: `${slugify(f.title)}-${id.slice(0, 6).toLowerCase()}`, originalLang: 'tr', title: { tr: f.title }, summary: { tr: '' }, regions: [f.region], category: f.category,
      status: 'pending', verification: 'needs_review', sensitive: false, reasons: ['editör taslağı'], sources, sourceCount: sources.length, image: null, author: 'ÖTÜKEN Haber Merkezi',
      publishedAt: at, fetchedAt: at, updatedAt: at, breaking: false, aiGenerated: false, history: [{ at, by: user.uid.slice(0, 6), note: 'Editör taslağı oluşturuldu' }],
    }), 'taslak oluşturuldu', id);
    set({ ...f, title: '', url: '' });
  };
  return (
    <form onSubmit={submit} className="card p-4 grid gap-2 sm:grid-cols-2 mb-4">
      <input className="input sm:col-span-2" required minLength={5} maxLength={200} placeholder="Başlık" value={f.title} onChange={(e) => set({ ...f, title: e.target.value })} />
      <select className="input" value={f.category} onChange={(e) => set({ ...f, category: e.target.value })}>{ALL_CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
      <select className="input" value={f.region} onChange={(e) => set({ ...f, region: e.target.value })}>{REGIONS.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}</select>
      <input className="input" placeholder="Kaynak adı" value={f.name} onChange={(e) => set({ ...f, name: e.target.value })} />
      <input className="input" placeholder="Kaynak bağlantısı (https://)" value={f.url} onChange={(e) => set({ ...f, url: e.target.value })} />
      <button className="btn">Taslak oluştur</button><p role="status" className="text-sm">{msg} Taslak “Onay bekleyen” sekmesinde düzenlenip yayımlanır.</p>
    </form>
  );
}

function AddSource() {
  const { act, msg } = useAct();
  const [f, set] = useState({ name: '', url: '', lang: 'tr', region: '', trust: 2 });
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!f.url.startsWith('https://')) return alert('Adres https:// ile başlamalı.');
    const id = `ozel-${slugify(f.name)}`;
    act(() => setDoc(doc(db!, 'sources', id), { ...f, enabled: true }), 'kaynak eklendi', id);
  };
  return (
    <form onSubmit={submit} className="card p-4 grid gap-2 sm:grid-cols-2 my-3">
      <input className="input" required placeholder="Kaynak adı" value={f.name} onChange={(e) => set({ ...f, name: e.target.value })} />
      <input className="input" required placeholder="RSS adresi (https://)" value={f.url} onChange={(e) => set({ ...f, url: e.target.value })} />
      <select className="input" value={f.lang} onChange={(e) => set({ ...f, lang: e.target.value })}>{['tr', 'en', 'az', 'ug', 'kk', 'ky', 'uz', 'tk', 'ru'].map((x) => <option key={x}>{x}</option>)}</select>
      <select className="input" value={f.region} onChange={(e) => set({ ...f, region: e.target.value })}><option value="">Yalnızca Türk dünyası eşleşmeleri</option>{REGIONS.map((r) => <option key={r.id} value={r.id}>Varsayılan: {r.name}</option>)}</select>
      <label className="text-sm sm:col-span-2"><input type="checkbox" checked={f.trust === 1} onChange={(e) => set({ ...f, trust: e.target.checked ? 1 : 2 })} /> Yerleşik, güvenilir ajans (hassas olmayan haberleri tek başına yayımlanabilir)</label>
      <button className="btn">Kaynak ekle</button><p role="status" className="text-sm">{msg}</p>
    </form>
  );
}

function Dashboard() {
  const s = useStatus();
  const feeds = useDoc<{ feeds: Record<string, { ok: boolean; items: number; error: string }> }>('system/feeds');
  const health = useDoc<{ at: number; weak: string[] }>('system/health');
  const runs = useCollection<SystemStatus & { id: string; at: number; errors: { source: string; message: string }[] }>('runs', 'r', () => [orderBy('at', 'desc'), limit(20)]);
  const pend = useCollection<Article>('articles', 'count-p', () => [where('status', '==', 'pending'), limit(200)]);
  const pub = useCollection<Article>('articles', 'count-y', () => [where('status', '==', 'published'), orderBy('publishedAt', 'desc'), limit(200)]);
  const day = pub.data.filter((a) => Date.now() - a.publishedAt < 86400_000).length;
  const stats: [string, string | number][] = [['Son başarılı tarama', fmt(s?.lastSuccessAt ?? 0)], ['Bir sonraki tarama (tahmini)', s?.lastRunAt ? fmt(s.lastRunAt + s.intervalMin * 60_000) : '—'], ['Takip edilen kaynak', s?.sourceCount ?? '—'], ['Başarısız kaynak', s?.failedSources ?? '—'], ['Son taramada yeni', s?.found ?? '—'], ['Son taramada yayımlanan', s?.published ?? '—'], ['Onay bekleyen', pend.data.length], ['Son 24 saatte yayın', day], ['AI durumu', s?.aiEnabled ? `${s.aiCalls} çağrı, ${s.aiErrors} hata` : 'Anahtar yok']];
  return (
    <>
      {isStale(s) && <p role="alert" className="card p-4 mb-4 border-l-4 border-red-600 font-semibold">⚠ Otomasyon çalışmıyor veya gecikiyor. GitHub Actions sekmesini kontrol edin.</p>}
      <dl className="grid gap-3 sm:grid-cols-3">{stats.map(([k, v]) => <div key={k} className="card p-3"><dt className="text-xs text-slate-500">{k}</dt><dd className="text-lg font-bold">{v}</dd></div>)}</dl>
      {health && <p className="text-sm mt-3">Günlük kontrol ({fmt(health.at)}): {health.weak.length ? `zayıf kaynaklar: ${health.weak.join(', ')}` : 'tüm kaynaklar sağlıklı'}</p>}
      <h2 className="sec">Kaynak durumu</h2>
      <Sources feeds={feeds?.feeds ?? {}} />
      <h2 className="sec">Tarama geçmişi, hata ve AI kayıtları</h2>
      <ul className="text-xs space-y-1">{runs.data.map((r) => <li key={r.id} className="card p-2">{fmt(r.at)} — yeni {r.found}, yayın {r.published}, bekleyen {r.pending}, başarısız {r.failedSources}, AI {r.aiCalls}/{r.aiErrors}{r.errors?.length ? <details><summary>{r.errors.length} hata</summary>{r.errors.map((e, i) => <p key={i}>{e.source}: {e.message}</p>)}</details> : null}</li>)}</ul>
    </>
  );
}

function Sources({ feeds }: { feeds: Record<string, { ok: boolean; items: number; error: string }> }) {
  const { act, msg } = useAct();
  const off = useCollection<{ id: string; enabled: boolean; name?: string; url?: string }>('sources', 's', () => []);
  const all = [...SOURCES, ...off.data.filter((x) => x.url).map((x) => ({ id: x.id, name: x.name! }))];
  return <><ul className="space-y-1">{all.map((s) => { const enabled = off.data.find((x) => x.id === s.id)?.enabled !== false; const f = feeds[s.id]; return <li key={s.id} className="card p-2 text-sm flex gap-3 items-center"><span className="flex-1">{s.name}<span className="block text-xs text-slate-500">{f ? (f.ok ? `✓ ${f.items} öğe` : `✗ ${f.error}`) : 'henüz taranmadı'}</span></span><button className="btn-ghost" onClick={() => act(() => setDoc(doc(db!, 'sources', s.id), { enabled: !enabled }, { merge: true }), enabled ? 'kaynak kapatıldı' : 'kaynak açıldı', s.id)}>{enabled ? 'Açık' : 'Kapalı'}</button></li>; })}</ul><p role="status">{msg}</p><AddSource /></>;
}

function Videos() {
  const { act, msg } = useAct();
  const list = useCollection<Video>('videos', 'adm', () => []);
  const [f, set] = useState({ url: '', title: '', publisher: '', type: VIDEO_TYPES[0], region: '', isLive: false, ok: false });
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const id = f.url.match(/(?:v=|youtu\.be\/|\/live\/|embed\/)([\w-]{11})/)?.[1];
    if (!id) return alert('Geçerli bir YouTube bağlantısı girin.');
    act(() => addDoc(collection(db!, 'videos'), { youtubeId: id, title: f.title, publisher: f.publisher, type: f.type, region: f.region, isLive: f.isLive, createdAt: Date.now() }), 'video eklendi', id);
  };
  return (
    <>
      <form onSubmit={submit} className="card p-4 grid gap-2 sm:grid-cols-2 mb-4">
        <input className="input" required placeholder="YouTube bağlantısı" value={f.url} onChange={(e) => set({ ...f, url: e.target.value })} />
        <input className="input" required placeholder="Başlık" value={f.title} onChange={(e) => set({ ...f, title: e.target.value })} />
        <input className="input" required placeholder="Yayıncı" value={f.publisher} onChange={(e) => set({ ...f, publisher: e.target.value })} />
        <select className="input" value={f.type} onChange={(e) => set({ ...f, type: e.target.value })}>{VIDEO_TYPES.map((x) => <option key={x}>{x}</option>)}</select>
        <select className="input" value={f.region} onChange={(e) => set({ ...f, region: e.target.value })}><option value="">Bölge yok</option>{REGIONS.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}</select>
        <label className="text-sm"><input type="checkbox" checked={f.isLive} onChange={(e) => set({ ...f, isLive: e.target.checked })} /> Şu an canlı</label>
        <label className="text-sm sm:col-span-2"><input type="checkbox" required checked={f.ok} onChange={(e) => set({ ...f, ok: e.target.checked })} /> Yayıncının gömme iznini kontrol ettim</label>
        <button className="btn">Ekle</button>
      </form>
      {list.data.map((v) => <div key={v.id} className="card p-2 mb-1 flex gap-2 text-sm items-center"><span className="flex-1">{v.title} {v.isLive && '(canlı)'}</span><button className="btn-ghost" onClick={() => act(() => updateDoc(doc(db!, 'videos', v.id), { isLive: !v.isLive }), 'canlı durumu', v.id)}>Canlı aç/kapat</button><button className="btn-ghost" onClick={() => confirm('Silinsin mi?') && act(() => deleteDoc(doc(db!, 'videos', v.id)), 'video silindi', v.id)}>Sil</button></div>)}
      <p role="status">{msg}</p>
    </>
  );
}

function Moderation() {
  const { act, msg } = useAct();
  const c = useCollection<{ id: string; name: string; text: string; uid: string }>('comments', 'mod', () => [where('status', '==', 'pending'), limit(50)]);
  const reports = useCollection<{ id: string; articleId: string }>('reports', 'r', () => [limit(50)]);
  const banned = useCollection<{ id: string }>('banned', 'b', () => [limit(100)]);
  const log = useCollection<{ id: string; at: number; by: string; action: string; target: string }>('audit', 'a', () => [orderBy('at', 'desc'), limit(40)]);
  return (
    <>
      <h2 className="sec">Bekleyen yorumlar</h2>
      {c.data.map((x) => <div key={x.id} className="card p-3 mb-2 text-sm"><b>{x.name}</b>: {x.text}<div className="flex gap-2 mt-2"><button className="btn" onClick={() => act(() => updateDoc(doc(db!, 'comments', x.id), { status: 'approved' }), 'yorum onayı', x.id)}>Onayla</button><button className="btn-ghost" onClick={() => act(() => deleteDoc(doc(db!, 'comments', x.id)), 'yorum silindi', x.id)}>Sil</button><button className="btn-ghost" onClick={() => act(() => { const b = writeBatch(db!); b.set(doc(db!, 'banned', x.uid), { at: Date.now() }); b.delete(doc(db!, 'comments', x.id)); return b.commit(); }, 'kullanıcı engellendi', x.uid)}>Engelle</button></div></div>)}
      <h2 className="sec">Kullanıcı yönetimi: engellenenler</h2>
      {banned.data.map((b) => <p key={b.id} className="text-sm">{b.id} <button className="underline cursor-pointer" onClick={() => act(() => deleteDoc(doc(db!, 'banned', b.id)), 'engel kaldırıldı', b.id)}>kaldır</button></p>)}
      <h2 className="sec">Hata bildirimleri</h2>
      {reports.data.map((r) => <p key={r.id} className="text-sm">Haber {r.articleId} <button className="underline cursor-pointer" onClick={() => act(() => deleteDoc(doc(db!, 'reports', r.id)), 'bildirim kapatıldı', r.id)}>kapat</button></p>)}
      <h2 className="sec">Denetim kayıtları</h2>
      <ul className="text-xs">{log.data.map((l) => <li key={l.id}>{fmt(l.at)} · {l.by.slice(0, 6)} · {l.action} · {l.target}</li>)}</ul>
      <p role="status">{msg}</p>
    </>
  );
}

export default function Admin() {
  const { isAdmin, user } = useApp();
  const [tab, setTab] = useState('Sistem');
  if (!isAdmin) return <p className="card p-6">{user ? 'Bu hesabın yönetici yetkisi yok.' : 'Yönetim paneli için giriş yapın.'}</p>;
  const tabs = ['Sistem', 'Onay bekleyen', 'Yayında', 'Reddedilen', 'Video', 'Yorum ve kayıtlar'];
  return (
    <>
      <h1 className="text-3xl font-bold mb-4">Medya Yönetim Merkezi</h1>
      <div className="flex flex-wrap gap-2 mb-5">{tabs.map((x) => <button key={x} className={`btn-ghost ${tab === x ? '!ring-turq bg-turq/10' : ''}`} onClick={() => setTab(x)}>{x}</button>)}</div>
      {tab === 'Sistem' && <Dashboard />}{tab === 'Onay bekleyen' && <><NewArticle /><Articles key="p" status="pending" /></>}{tab === 'Yayında' && <Articles key="y" status="published" />}{tab === 'Reddedilen' && <Articles key="r" status="rejected" />}{tab === 'Video' && <Videos />}{tab === 'Yorum ve kayıtlar' && <Moderation />}
    </>
  );
}
