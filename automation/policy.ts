import type { SourceRef, Status, Verification } from '../shared/types';

export interface PolicyInput { sources: (SourceRef & { trust: 1 | 2 })[]; sensitiveReasons: string[]; hasDate: boolean; hasTurkish: boolean; autoSingleTrusted: boolean }
export interface Decision { status: Status; verification: Verification; reasons: string[] }

export function decide(i: PolicyInput): Decision {
  const groups = new Set(i.sources.map((s) => s.group)).size;
  const official = i.sources.some((s) => s.official);
  const verification: Verification = official ? 'primary' : groups >= 2 ? 'multi' : 'unverified';
  const reasons = [...i.sensitiveReasons];
  if (reasons.length) return { status: 'pending', verification: 'needs_review', reasons };
  if (!i.hasDate) return { status: 'pending', verification: 'needs_review', reasons: ['kaynakta yayın tarihi yok'] };
  if (!i.hasTurkish) return { status: 'pending', verification, reasons: ['Türkçe özet yok (AI anahtarı yok veya işlem başarısız)'] };
  if (official || groups >= 2) return { status: 'published', verification, reasons };
  if (i.autoSingleTrusted && i.sources[0]?.trust === 1) return { status: 'published', verification, reasons };
  return { status: 'pending', verification, reasons: ['tek kaynak'] };
}
