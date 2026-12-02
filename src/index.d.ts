export declare const DEFAULT_BASE_URL: string;
export declare const VERSION: string;
export declare const MAX_RETRY_WAIT_S: number;
export declare const MAX_IDS: number;

export type Shelf = 'want' | 'reading' | 'read';
export type Scope = 'catalog:read' | 'shelf:read' | 'goal:read';

export interface Me {
  reader: { handle: string | null; public: boolean; url: string | null };
  key: { id: string; name: string; scopes: Scope[] };
}
export interface ShelfBook {
  id: string;
  title: string;
  authors: string[];
  year: number | null;
  isbn: string | null;
  cover: string;
  shelf: Shelf;
  finishedOn: string | null;
  favourite: boolean;
  /** Use as given: it carries Stoa's Amazon Associates tag. */
  amazonUrl: string;
}
export interface Goal { year: number; target: number | null; read: number }
export interface Book { id: string; title: string; authors: string[]; year: number | null; url: string | null }

export declare class StoaError extends Error {
  status: number;
  code: string | null;
  retryAfter: number | null;
}

export interface StoaOptions {
  apiKey: string;
  /** Names your app in Stoa's logs, like "my-app/1.0". */
  userAgent?: string;
  baseUrl?: string;
  fetch?: typeof fetch;
  retries?: 0 | 1;
}

export declare class Stoa {
  constructor(options: StoaOptions);
  readonly me: { get(): Promise<Me> };
  readonly shelf: { list(options?: { shelf?: Shelf }): Promise<ShelfBook[]> };
  readonly goals: { get(options?: { year?: number }): Promise<Goal> };
  readonly books: { get(id: string): Promise<Book>; getMany(ids: Iterable<string>): Promise<Book[]> };
}
