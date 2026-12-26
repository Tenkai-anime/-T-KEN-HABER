export const LANG_IDS = ['tr', 'en', 'az', 'ug', 'kk', 'ky', 'uz', 'tk'] as const;
export type Lang = (typeof LANG_IDS)[number];
export type Verification =
  | 'verified'        // Doğrulanmış (yalnızca editör verir)
  | 'primary'         // Birincil kaynakla desteklenmiş
  | 'multi'           // Birden fazla kaynakla desteklenmiş
  | 'unverified'      // Doğrulanmayı bekliyor
  | 'disputed'        // Tartışmalı iddia
  | 'needs_review';   // Yönetici incelemesi gerekiyor
export type Status = 'published' | 'pending' | 'rejected';

export interface SourceRef { id: string; name: string; group: string; url: string; title: string; publishedAt: number; official: boolean }
export interface NewsImage { url: string; credit: string; source: string; license: string; licenseUrl: string; alt: string; caption: string }
export interface HistoryEntry { at: number; by: string; note: string }
export type Localized = Partial<Record<Lang, string>>;

export interface Article {
  id: string;
  slug: string;
  originalLang: string;
  title: Localized;
  summary: Localized;
  regions: string[];
  category: string;
  status: Status;
  verification: Verification;
  sensitive: boolean;
  reasons: string[];
  sources: SourceRef[];
  sourceCount: number;
  image: NewsImage | null;
  author: string;
  publishedAt: number;
  fetchedAt: number;
  updatedAt: number;
  breaking: boolean;
  aiGenerated: boolean;
  history: HistoryEntry[];
}

export interface SystemStatus {
  lastRunAt: number;
  lastSuccessAt: number;
  intervalMin: number;
  sourceCount: number;
  failedSources: number;
  found: number;
  published: number;
  pending: number;
  aiCalls: number;
  aiErrors: number;
  aiEnabled: boolean;
}
