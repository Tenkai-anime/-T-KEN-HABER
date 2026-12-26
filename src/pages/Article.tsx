import { arrayRemove, arrayUnion, collection, doc, getDocs, limit, query, serverTimestamp, setDoc, where, writeBatch } from 'firebase/firestore';
import { useEffect, useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import type { Article } from '../../shared/types';
import { ALL_CATEGORIES, REGIONS } from '../../shared/taxonomy';
import { safeUrl } from '../../shared/text';
import { Badge, Card, pick } from '../components/News';
import { db } from '../lib/firebase';
import { useApp } from '../lib/ctx';
import { fmt, useCollection, useNews } from '../lib/data';
import { t } from '../lib/i18n';
import { NotFound } from './Static';

interface Comment { id: string; name: string; text: string }

function Comments({ articleId }: { articleId: string }) {
  const { user } = useApp();
  const [text, setText] = useState(''); const [msg, setMsg] = useState('');
  const list = useCollection<Comment>('comments', articleId, () => [where('articleId', '==', articleId), where('status', '==', 'approved'), limit(50)]);
  async function send(e: FormEvent) {
    e.preventDefault();
    if (!db || !user) return;
    const batch = writeBatch(db);
    batch.set(doc(collection(db, 'comments')), { articleId, uid: user.uid, name: (user.displayName || 'Okuyucu').slice(0, 40), text: text.trim(), status: 'pending', createdAt: serverTimestamp() });
    batch.set(doc(db, 'rate', user.uid), { at: serverTimestamp() });
    try { await batch.commit(); setText(''); setMsg('Yorumunuz editör onayına gönderildi.'); }
    catch { setMsg('Gönderilemedi. İki yorum arasında en az 30 saniye beklemelisiniz.'); }
  }
  return (
    <section>
      <h2 className="sec">Yorumlar</h2>
      {list.data.map((c) => <p key={c.id} className="card p-3 mb-2 text-sm"><b>{c.name}: </b>{c.text}</p>)}
      {!user ? <p className="text-sm">Yorum için <Link to="/hesap" className="text-turq underline">giriş yapın</Link>.</p> : !user.emailVerified ? <p className="text-sm">Yorum için e-posta adresinizi doğrulayın.</p> : (
        <form onSubmit={send} className="flex flex-col gap-2 max-w-xl">
          <textarea className="input" rows={3} required minLength={3} maxLength={1000} value={text} onChange={(e) => setText(e.target.value)} aria-label="Yorumunuz" />
          <button className="btn self-start">Gönder</button>
        </form>
      )}
      <p role="status" className="text-sm mt-2">{msg}</p>
    </section>
  );
}

export default function ArticlePage() {
  const { slug = '' } = useParams();
  const { lang, user, profile } = useApp();
  const [a, setA] = useState<Article | null | undefined>(undefined);
  const [shared, setShared] = useState('');
  useEffect(() => {
    setA(undefined);
    if (!db) return setA(null);
    getDocs(query(collection(db, 'articles'), where('status', '==', 'published'), where('slug', '==', slug), limit(1)))
      .then((q) => setA(q.empty ? null : (q.docs[0].data() as Article)), () => setA(null));
  }, [slug]);
  const related = useNews({ region: a?.regions[0], max: 4 });
  const title = a ? pick(a.title, lang, a.originalLang) : '';
  useEffect(() => { if (title) document.title = `${title} | ÖTÜKEN`; return () => { document.title = 'ÖTÜKEN — Türk Dünyasının Gündemi'; }; }, [title]);
  if (a === undefined) return <p role="status">Yükleniyor…</p>;
  if (!a) return <NotFound />;
  const saved = profile.saved.includes(a.id);
  const save = () => db && user && setDoc(doc(db, 'users', user.uid), { saved: saved ? arrayRemove(a.id) : arrayUnion(a.id) }, { merge: true });
  const share = async () => {
    try { if (navigator.share) await navigator.share({ title, url: location.href }); else { await navigator.clipboard.writeText(location.href); setShared('Bağlantı kopyalandı.'); } } catch { /* kullanıcı vazgeçti */ }
  };
  const report = () => db && user && setDoc(doc(db, 'reports', `${a.id}_${user.uid}`), { articleId: a.id, uid: user.uid, createdAt: serverTimestamp() }).then(() => setShared('Bildiriminiz alındı.'), () => setShared('Bildirim gönderilemedi.'));
  return (
    <article className="max-w-3xl mx-auto">
      <nav aria-label="Sayfa yolu" className="text-xs text-slate-500 mb-3"><Link to="/">Ana Sayfa</Link> › {a.regions[0] && <Link to={`/bolge/${a.regions[0]}`}>{REGIONS.find((r) => r.id === a.regions[0])?.name}</Link>} › <Link to={`/kategori/${a.category}`}>{ALL_CATEGORIES.find((c) => c.id === a.category)?.name}</Link></nav>
      <h1 className="text-3xl md:text-4xl font-bold leading-tight mb-3">{title}</h1>
      <div className="flex flex-wrap gap-3 items-center text-sm text-slate-500 mb-4"><span>{a.author}</span><time>{fmt(a.publishedAt)}</time><Badge a={a} /></div>
      {!a.title[lang] && <p className="text-xs text-gold mb-3">{t(lang, 'untranslated')}</p>}
      {a.image && <figure className="mb-4"><img src={a.image.url} alt={a.image.alt} referrerPolicy="no-referrer" className="w-full rounded-lg" /><figcaption className="text-xs text-slate-500 mt-1">{a.image.caption} Kredi: {a.image.credit}. <a className="underline" href={safeUrl(a.image.source)} target="_blank" rel="noopener noreferrer">Kaynak</a> · Lisans: {a.image.licenseUrl ? <a className="underline" href={safeUrl(a.image.licenseUrl)} target="_blank" rel="noopener noreferrer">{a.image.license}</a> : a.image.license}</figcaption></figure>}
      <p className="text-lg leading-relaxed whitespace-pre-line">{pick(a.summary, lang, a.originalLang)}</p>
      {a.verification === 'unverified' && <p className="mt-3 text-sm text-gold">Bu bilgi tek kaynağa dayanmaktadır ({a.sources[0]?.name}); bağımsız olarak doğrulanmamıştır.</p>}
      <div className="flex flex-wrap gap-2 mt-5">
        <button className="btn" onClick={share}>Paylaş</button>
        {user ? <><button className="btn-ghost" onClick={save}>{saved ? '★ Kaydedildi' : '☆ Kaydet'}</button><button className="btn-ghost" onClick={report}>Hata bildir</button></> : <Link to="/hesap" className="btn-ghost">Kaydetmek için giriş yapın</Link>}
      </div>
      <p role="status" className="text-sm mt-2">{shared}</p>
      <h2 className="sec">{t(lang, 'sources')}</h2>
      <ul className="space-y-2">{a.sources.map((s) => <li key={s.url} className="card p-3 text-sm"><a href={safeUrl(s.url)} target="_blank" rel="noopener noreferrer" className="font-semibold text-teal-700 dark:text-turq underline">{s.name}</a> — {s.title} <span className="text-slate-500">({fmt(s.publishedAt)})</span></li>)}</ul>
      <h2 className="sec">Güncelleme geçmişi</h2>
      <ul className="text-sm text-slate-500">{a.history.map((h, i) => <li key={i}>{fmt(h.at)} — {h.note}</li>)}</ul>
      <Comments articleId={a.id} />
      <h2 className="sec">İlgili haberler</h2>
      <div className="grid gap-3 sm:grid-cols-3">{related.data.filter((x) => x.id !== a.id).slice(0, 3).map((x) => <Card key={x.id} a={x} />)}</div>
    </article>
  );
}
