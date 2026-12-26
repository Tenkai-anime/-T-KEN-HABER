import { Link } from 'react-router-dom';
import { HISTORY, ON_THIS_DAY, TIMELINE } from '../lib/history';

export const NotFound = () => <div className="text-center py-16"><h1 className="text-2xl font-bold">Sayfa bulunamadı</h1><Link to="/" className="text-turq underline">Ana sayfaya dön</Link></div>;

export function HistoryPage() {
  const d = new Date(); const today = ON_THIS_DAY[`${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`];
  return (
    <>
      <h1 className="text-3xl font-bold mb-4">Türk Tarihi Dijital Arşivi</h1>
      <div className="card p-4 border-l-4 border-gold mb-6"><h2 className="font-bold">Bugün tarihte</h2>{today ? today.map((x) => <p key={x}>{x}</p>) : <p className="text-sm text-slate-500">Arşivde bu güne ait kayıt henüz yok.</p>}</div>
      <div className="grid gap-4 md:grid-cols-2">{HISTORY.map((h) => <section key={h.id} id={h.id} className="card p-5"><p className="text-gold text-sm">{h.period}</p><h2 className="text-2xl font-bold mb-2">{h.name}</h2><p className="mb-3">{h.text}</p><p className="text-sm"><b>Şahsiyetler:</b> {h.figures}</p><p className="text-sm"><b>Belgeler:</b> {h.documents}</p><p className="text-xs text-slate-500 mt-2">Kaynakça: {h.sources.join('; ')}</p></section>)}</div>
      <h2 className="sec">Zaman çizelgesi</h2>
      <ol className="border-s-2 border-turq ps-4 space-y-2">{TIMELINE.map(([y, e]) => <li key={y}><b className="text-gold">{y}</b> — {e}</li>)}</ol>
    </>
  );
}

export const About = () => (
  <div className="max-w-2xl space-y-3">
    <h1 className="text-3xl font-bold">Yayın ilkeleri</h1>
    <p>ÖTÜKEN, haberleri kaynaklarına bağlantı vererek yayımlar. Hassas iddialar editör onayı olmadan yayımlanmaz. Tek kaynağa dayanan bilgiler açıkça belirtilir.</p>
    <p>Yapay zekâ yalnızca kaynak metinden özet ve çeviri üretmek için kullanılır; bu haberlerin yazar satırında belirtilir. AI destekli metinlerde hata olabilir, kaynağa bakınız.</p>
    <p>Arşiv görselleri olayın fotoğrafı değildir ve görselin altında belirtilir.</p>
    <h2 className="sec">Gizlilik</h2>
    <p>Üyelikte e-posta adresi ve görünen ad, Google Firebase üzerinde saklanır. Tanıklık veren kişilerin kimlik bilgileri yayımlanmaz.</p>
    <h2 className="sec">İletişim ve düzeltme</h2>
    <p>Bir haberde hata görürseniz haber sayfasındaki “Hata bildir” düğmesini kullanın. (Yayıncı iletişim adresi yayına almadan önce buraya eklenmelidir.)</p>
  </div>
);
