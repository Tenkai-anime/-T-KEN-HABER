import { CATEGORIES, REGIONS } from '../shared/taxonomy';
import { hasWord } from '../shared/text';

export function detectRegions(title: string, excerpt: string): string[] {
  const text = `${title}. ${excerpt}`;
  return REGIONS.map((r) => ({ id: r.id, score: r.keywords.reduce((n, k) => n + (hasWord(title, k) ? 3 : hasWord(text, k) ? 1 : 0), 0) }))
    .filter((r) => r.score > 0).sort((a, b) => b.score - a.score).slice(0, 3).map((r) => r.id);
}

export function detectCategory(title: string, excerpt: string): string {
  let best = 'gundem', bestScore = 0;
  for (const c of CATEGORIES) {
    const score = c.keywords.reduce((n, k) => n + (hasWord(title, k) ? 3 : hasWord(excerpt, k) ? 1 : 0), 0);
    if (score > bestScore) { best = c.id; bestScore = score; }
  }
  return best;
}

const SENSITIVE: [string, string[]][] = [
  ['can kaybı veya şiddet', ['öldü', 'ölü', 'öldürül', 'hayatını kaybet', 'killed', 'dead', 'death', 'saldırı', 'attack', 'patlama', 'explosion', 'çatışma', 'savaş', 'war', 'terör', 'terror', 'darbe', 'coup', 'katliam', 'massacre', 'zulm', 'mühimmat', 'füze', 'missile', 'roket', 'bomba', 'bombaladı', 'bombardıman', 'vuruldu', 'suikast', 'assassinat', 'şehit', 'cinayet', 'murder']],
  ['hak ihlali iddiası', ['gözaltı', 'tutukl', 'detain', 'detention', 'arrest', 'işkence', 'tortur', 'soykırım', 'genocide', 'kamp', 'camp', 'zorla', 'forced', 'kayıp', 'disappear', 'sentenc', 'hapis', 'prison', 'persecut', 'tecavüz', 'rape', 'istismar', 'abuse']],
  ['iddia veya suçlama', ['iddia', 'alleg', 'claim', 'suçla', 'accus', 'yolsuzluk', 'corruption']],
  ['tanıklık veya kişisel veri', ['tanık', 'testimon', 'witness']],
];

export function sensitiveReasons(title: string, excerpt: string, regions: string[], category: string): string[] {
  const text = `${title}. ${excerpt}`;
  const out = SENSITIVE.filter(([, words]) => words.some((w) => hasWord(text, w))).map(([label]) => label);
  if (regions.includes('dogu-turkistan')) out.push('Doğu Türkistan haberi: editör onayı zorunlu');
  if (category === 'insan-haklari') out.push('insan hakları kategorisi');
  return out;
}
