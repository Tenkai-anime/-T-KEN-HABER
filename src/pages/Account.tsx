import { createUserWithEmailAndPassword, sendEmailVerification, sendPasswordResetEmail, signInWithEmailAndPassword, signOut, updateProfile } from 'firebase/auth';
import { arrayUnion, doc, setDoc } from 'firebase/firestore';
import { useState, type FormEvent } from 'react';
import { ALL_CATEGORIES, REGIONS } from '../../shared/taxonomy';
import { auth, db, pushToken } from '../lib/firebase';
import { useApp } from '../lib/ctx';
import { useNews } from '../lib/data';
import { Grid } from '../components/News';

export default function Account() {
  const { user, profile } = useApp();
  const [reg, setReg] = useState(false);
  const [f, set] = useState({ name: '', email: '', password: '' });
  const [msg, setMsg] = useState('');
  const news = useNews({ max: 100 });
  if (!auth || !db) return <p>Üyelik için Firebase yapılandırması gerekli.</p>;
  const run = async (fn: () => Promise<unknown>, ok = '') => { try { await fn(); setMsg(ok); } catch (e) { setMsg(`İşlem başarısız: ${(e as { code?: string }).code ?? 'bilinmeyen hata'}`); } };
  const submit = (e: FormEvent) => {
    e.preventDefault();
    run(async () => {
      if (!reg) return signInWithEmailAndPassword(auth!, f.email, f.password);
      const c = await createUserWithEmailAndPassword(auth!, f.email, f.password);
      await updateProfile(c.user, { displayName: f.name.slice(0, 40) });
      await sendEmailVerification(c.user);
    }, reg ? 'Doğrulama e-postası gönderildi.' : '');
  };
  if (!user) return (
    <form onSubmit={submit} className="card p-6 max-w-sm mx-auto flex flex-col gap-3">
      <h1 className="text-2xl font-bold">{reg ? 'Üye ol' : 'Giriş yap'}</h1>
      {reg && <label className="text-sm">Ad<input className="input" required maxLength={40} value={f.name} onChange={(e) => set({ ...f, name: e.target.value })} /></label>}
      <label className="text-sm">E-posta<input className="input" type="email" required value={f.email} onChange={(e) => set({ ...f, email: e.target.value })} /></label>
      <label className="text-sm">Parola<input className="input" type="password" required minLength={8} value={f.password} onChange={(e) => set({ ...f, password: e.target.value })} /></label>
      <button className="btn">{reg ? 'Üye ol' : 'Giriş yap'}</button>
      <button type="button" className="text-sm underline cursor-pointer" onClick={() => setReg(!reg)}>{reg ? 'Zaten üyeyim' : 'Hesap oluştur'}</button>
      {!reg && <button type="button" className="text-sm underline cursor-pointer" onClick={() => f.email ? run(() => sendPasswordResetEmail(auth!, f.email), 'Sıfırlama e-postası gönderildi.') : setMsg('Önce e-posta adresinizi yazın.')}>Parolamı unuttum</button>}
      <p role="status" className="text-sm">{msg}</p>
    </form>
  );
  const patch = (p: object) => run(() => setDoc(doc(db!, 'users', user.uid), p, { merge: true }));
  const flip = (list: string[], id: string) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);
  const notify = async (on: boolean) => { if (on && 'Notification' in window && (await Notification.requestPermission()) !== 'granted') return setMsg('Tarayıcı bildirim izni verilmedi.'); await patch({ notify: on });
    if (!on) return patch({ pushTokens: [] });
    try {
      const token = await pushToken();
      if (token) await patch({ pushTokens: arrayUnion(token) });
      else setMsg('Bildirimler yalnızca sayfa açıkken çalışacak.');
    } catch { setMsg('Kapalıyken bildirim kurulamadı; sayfa açıkken çalışacak.'); }
  };
  return (
    <>
      <h1 className="text-3xl font-bold">{user.displayName || user.email}</h1>
      <p className="text-sm text-slate-500 mb-3">{user.email} {user.emailVerified ? '✓ doğrulandı' : '— doğrulanmadı'}</p>
      <div className="flex gap-2">{!user.emailVerified && <button className="btn" onClick={() => run(() => sendEmailVerification(user), 'Gönderildi.')}>Doğrulama gönder</button>}<button className="btn-ghost" onClick={() => signOut(auth!)}>Çıkış</button></div>
      <p role="status" className="text-sm mt-2">{msg}</p>
      <h2 className="sec">Ülke takibi</h2>
      <div className="flex flex-wrap gap-2">{REGIONS.map((r) => <button key={r.id} aria-pressed={profile.regions.includes(r.id)} className={`btn-ghost ${profile.regions.includes(r.id) ? '!ring-turq bg-turq/10' : ''}`} onClick={() => patch({ regions: flip(profile.regions, r.id) })}>{r.name}</button>)}</div>
      <h2 className="sec">Kategori takibi</h2>
      <div className="flex flex-wrap gap-2">{ALL_CATEGORIES.map((c) => <button key={c.id} aria-pressed={profile.categories.includes(c.id)} className={`btn-ghost ${profile.categories.includes(c.id) ? '!ring-turq bg-turq/10' : ''}`} onClick={() => patch({ categories: flip(profile.categories, c.id) })}>{c.name}</button>)}</div>
      <label className="flex gap-2 mt-4 text-sm"><input type="checkbox" checked={profile.notify} onChange={(e) => notify(e.target.checked)} />Takip ettiklerim için bildirim gönder</label>
      <h2 className="sec">Kaydedilen haberler</h2>
      <Grid state={{ ...news, data: news.data.filter((a) => profile.saved.includes(a.id)) }} empty="Kaydedilen haber yok (son 100 haber içinde)." />
    </>
  );
}
