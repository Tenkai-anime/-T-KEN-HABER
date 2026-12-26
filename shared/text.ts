export const lower = (s: string) => s.toLocaleLowerCase('tr-TR').replace(/i̇/g, 'i');

/** Anahtar sözcük, sözcük başında aranır. "I" farkı için hem TR hem EN küçük harf denenir. */
export function hasWord(text: string, keyword: string): boolean {
  const k = keyword.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  // Kısa kökler (ufa, tuva) tam sözcük veya kesme ekiyle eşleşmeli.
  const end = keyword.trim().length <= 4 ? '(?![\\p{L}\\p{N}])' : '';
  const re = new RegExp(`(^|[^\\p{L}\\p{N}])${k.trim()}${end}`, 'u');
  return re.test(lower(text)) || re.test(text.toLowerCase());
}

export function slugify(s: string): string {
  const map: Record<string, string> = { ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u', ə: 'e' };
  return lower(s).replace(/[çğıöşüə]/g, (c) => map[c] ?? c).normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80) || 'haber';
}

export const safeUrl = (u: string | undefined | null): string => (u && /^https?:\/\//i.test(u.trim()) ? u.trim() : '');
