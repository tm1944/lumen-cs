import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type {
  BookMeta,
  Bookmark,
  Highlight,
  PageNote,
  UserPreferences,
} from '../types/lumen';

interface LumenDBSchema extends DBSchema {
  books: {
    key: string;
    value: BookMeta;
    indexes: { 'by-lastOpenedAt': number };
  };
  files: {
    key: string;
    value: { id: string; data: ArrayBuffer };
  };
  highlights: {
    key: string;
    value: Highlight;
    indexes: { 'by-bookId': string };
  };
  notes: {
    key: string;
    value: PageNote;
    indexes: { 'by-bookId': string };
  };
  bookmarks: {
    key: string;
    value: Bookmark;
    indexes: { 'by-bookId': string };
  };
}

const DB_NAME = 'lumen-cs-reader-db';
const DB_VERSION = 1;
const PREFS_KEY = 'lumen-preferences-v1';

export const DEFAULT_PREFERENCES: UserPreferences = {
  theme: 'dark',
  zoom: 1.15,
  sidebarOpen: true,
  pomodoroMinutes: 25,
  breakMinutes: 5,
};

let dbPromise: Promise<IDBPDatabase<LumenDBSchema>> | null = null;

function getDB(): Promise<IDBPDatabase<LumenDBSchema>> {
  if (!dbPromise) {
    dbPromise = openDB<LumenDBSchema>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        const booksStore = db.createObjectStore('books', { keyPath: 'id' });
        booksStore.createIndex('by-lastOpenedAt', 'lastOpenedAt');

        db.createObjectStore('files', { keyPath: 'id' });

        const hlStore = db.createObjectStore('highlights', { keyPath: 'id' });
        hlStore.createIndex('by-bookId', 'bookId');

        const notesStore = db.createObjectStore('notes', { keyPath: 'id' });
        notesStore.createIndex('by-bookId', 'bookId');

        const bmStore = db.createObjectStore('bookmarks', { keyPath: 'id' });
        bmStore.createIndex('by-bookId', 'bookId');
      },
    });
  }
  return dbPromise;
}

export function loadPreferences(): UserPreferences {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (!raw) return { ...DEFAULT_PREFERENCES };
    return { ...DEFAULT_PREFERENCES, ...JSON.parse(raw) };
  } catch {
    return { ...DEFAULT_PREFERENCES };
  }
}

export function savePreferences(prefs: UserPreferences): void {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // ignore quota errors
  }
}

// Books
export async function listBooks(): Promise<BookMeta[]> {
  const db = await getDB();
  const books = await db.getAll('books');
  return books.sort((a, b) => b.lastOpenedAt - a.lastOpenedAt);
}

export async function getBook(id: string): Promise<BookMeta | undefined> {
  const db = await getDB();
  return db.get('books', id);
}

export async function saveBook(meta: BookMeta, data?: ArrayBuffer): Promise<void> {
  const db = await getDB();
  const tx = db.transaction(data ? ['books', 'files'] : ['books'], 'readwrite');
  await tx.objectStore('books').put(meta);
  if (data) {
    await tx.objectStore('files').put({ id: meta.id, data });
  }
  await tx.done;
}

export async function getBookFile(id: string): Promise<ArrayBuffer | undefined> {
  const db = await getDB();
  const entry = await db.get('files', id);
  return entry?.data;
}

export async function deleteBook(id: string): Promise<void> {
  const db = await getDB();
  const tx = db.transaction(['books', 'files', 'highlights', 'notes', 'bookmarks'], 'readwrite');
  await tx.objectStore('books').delete(id);
  await tx.objectStore('files').delete(id);

  const hlKeys = await tx.objectStore('highlights').index('by-bookId').getAllKeys(id);
  for (const key of hlKeys) await tx.objectStore('highlights').delete(key);

  const noteKeys = await tx.objectStore('notes').index('by-bookId').getAllKeys(id);
  for (const key of noteKeys) await tx.objectStore('notes').delete(key);

  const bmKeys = await tx.objectStore('bookmarks').index('by-bookId').getAllKeys(id);
  for (const key of bmKeys) await tx.objectStore('bookmarks').delete(key);

  await tx.done;
}

// Highlights
export async function listHighlights(bookId: string): Promise<Highlight[]> {
  const db = await getDB();
  const items = await db.getAllFromIndex('highlights', 'by-bookId', bookId);
  return items.sort((a, b) => a.page - b.page || a.createdAt - b.createdAt);
}

export async function listAllHighlights(): Promise<Highlight[]> {
  const db = await getDB();
  return db.getAll('highlights');
}

export async function saveHighlight(highlight: Highlight): Promise<void> {
  const db = await getDB();
  await db.put('highlights', highlight);
}

export async function deleteHighlight(id: string): Promise<void> {
  const db = await getDB();
  await db.delete('highlights', id);
}

// Notes
export async function listNotes(bookId: string): Promise<PageNote[]> {
  const db = await getDB();
  const items = await db.getAllFromIndex('notes', 'by-bookId', bookId);
  return items.sort((a, b) => a.page - b.page || b.updatedAt - a.updatedAt);
}

export async function listAllNotes(): Promise<PageNote[]> {
  const db = await getDB();
  return db.getAll('notes');
}

export async function saveNote(note: PageNote): Promise<void> {
  const db = await getDB();
  await db.put('notes', note);
}

export async function deleteNote(id: string): Promise<void> {
  const db = await getDB();
  await db.delete('notes', id);
}

// Bookmarks
export async function listBookmarks(bookId: string): Promise<Bookmark[]> {
  const db = await getDB();
  const items = await db.getAllFromIndex('bookmarks', 'by-bookId', bookId);
  return items.sort((a, b) => a.page - b.page || a.createdAt - b.createdAt);
}

export async function listAllBookmarks(): Promise<Bookmark[]> {
  const db = await getDB();
  return db.getAll('bookmarks');
}

export async function saveBookmark(bookmark: Bookmark): Promise<void> {
  const db = await getDB();
  await db.put('bookmarks', bookmark);
}

export async function deleteBookmark(id: string): Promise<void> {
  const db = await getDB();
  await db.delete('bookmarks', id);
}
