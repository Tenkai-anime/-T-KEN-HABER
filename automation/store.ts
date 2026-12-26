import type { Source } from './sources';
import type { Article, SystemStatus } from '../shared/types';

/** Kota dostu dizin: görülen bağlantılar ve son 72 saatin başlıkları iki belgede tutulur. */
export interface IndexEntry { id: string; titles: string[]; groups: string[]; at: number }
export interface Index { seen: Record<string, number>; recent: IndexEntry[] }
export interface RunError { source: string; message: string }
export type Feeds = Record<string, { ok: boolean; items: number; error: string }>;

export interface Store {
  loadIndex(): Promise<Index>;
  saveIndex(i: Index): Promise<void>;
  create(a: Article): Promise<void>;
  update(id: string, mutate: (a: Article) => void): Promise<void>;
  sourceConfig(): Promise<{ disabled: Set<string>; custom: Source[] }>;
  status(): Promise<Partial<SystemStatus>>;
  writeRun(status: Partial<SystemStatus>, errors: RunError[], feeds: Feeds): Promise<void>;
}

export class MemoryStore implements Store {
  articles = new Map<string, Article>(); index: Index = { seen: {}, recent: [] }; disabled = new Set<string>();
  last: Partial<SystemStatus> = {}; errors: RunError[] = []; feeds: Feeds = {};
  async loadIndex() { return structuredClone(this.index); }
  async saveIndex(i: Index) { this.index = structuredClone(i); }
  async create(a: Article) { this.articles.set(a.id, structuredClone(a)); }
  async update(id: string, mutate: (a: Article) => void) { const a = this.articles.get(id); if (a) mutate(a); }
  custom: Source[] = [];
  async sourceConfig() { return { disabled: this.disabled, custom: this.custom }; }
  async status() { return this.last; }
  async writeRun(s: Partial<SystemStatus>, errors: RunError[], feeds: Feeds) { this.last = { ...this.last, ...s }; this.errors = errors; this.feeds = feeds; }
}
