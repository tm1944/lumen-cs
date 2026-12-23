export type ReadingTheme = 'light' | 'sepia' | 'dark' | 'midnight';

export type HighlightCategory =
  | 'concept'
  | 'definition'
  | 'algorithm'
  | 'formula'
  | 'question';

export interface CategoryMeta {
  id: HighlightCategory;
  label: string;
  shortLabel: string;
  description: string;
  swatch: string;
  overlayBg: string;
  overlayBorder: string;
  badgeClass: string;
  shortcut: string;
}

export const HIGHLIGHT_CATEGORIES: Record<HighlightCategory, CategoryMeta> = {
  concept: {
    id: 'concept',
    label: 'Core Concept',
    shortLabel: 'Concept',
    description: 'Key ideas and mental models',
    swatch: '#f59e0b',
    overlayBg: 'rgba(245, 158, 11, 0.32)',
    overlayBorder: 'rgba(245, 158, 11, 0.7)',
    badgeClass: 'bg-amber-500/15 text-amber-400 border-amber-500/30',
    shortcut: '1',
  },
  definition: {
    id: 'definition',
    label: 'Definition / Theorem',
    shortLabel: 'Theorem',
    description: 'Formal definitions, invariants, proofs',
    swatch: '#3b82f6',
    overlayBg: 'rgba(59, 130, 246, 0.30)',
    overlayBorder: 'rgba(59, 130, 246, 0.7)',
    badgeClass: 'bg-blue-500/15 text-blue-400 border-blue-500/30',
    shortcut: '2',
  },
  algorithm: {
    id: 'algorithm',
    label: 'Algorithm / Code',
    shortLabel: 'Algorithm',
    description: 'Pseudocode, implementations, patterns',
    swatch: '#10b981',
    overlayBg: 'rgba(16, 185, 129, 0.28)',
    overlayBorder: 'rgba(16, 185, 129, 0.7)',
    badgeClass: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
    shortcut: '3',
  },
  formula: {
    id: 'formula',
    label: 'Formula / Complexity',
    shortLabel: 'Complexity',
    description: 'Big-O bounds, recurrences, math',
    swatch: '#a855f7',
    overlayBg: 'rgba(168, 85, 247, 0.30)',
    overlayBorder: 'rgba(168, 85, 247, 0.7)',
    badgeClass: 'bg-purple-500/15 text-purple-400 border-purple-500/30',
    shortcut: '4',
  },
  question: {
    id: 'question',
    label: 'Question / Revisit',
    shortLabel: 'Revisit',
    description: 'Confusing parts or exam review items',
    swatch: '#f43f5e',
    overlayBg: 'rgba(244, 63, 94, 0.30)',
    overlayBorder: 'rgba(244, 63, 94, 0.7)',
    badgeClass: 'bg-rose-500/15 text-rose-400 border-rose-500/30',
    shortcut: '5',
  },
};

export const CATEGORY_LIST: CategoryMeta[] = Object.values(HIGHLIGHT_CATEGORIES);

/** Normalized rect in [0, 1] relative to the PDF page dimensions */
export interface NormalizedRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export type FlashcardConfidence = 'new' | 'again' | 'hard' | 'good' | 'easy';

export interface FlashcardData {
  front: string;
  back: string;
  confidence: FlashcardConfidence;
  reviewCount: number;
  lastReviewedAt?: number;
}

export interface Highlight {
  id: string;
  bookId: string;
  page: number;
  text: string;
  rects: NormalizedRect[];
  category: HighlightCategory;
  note?: string;
  flashcard?: FlashcardData;
  createdAt: number;
  updatedAt: number;
}

export interface PageNote {
  id: string;
  bookId: string;
  page: number;
  title: string;
  content: string;
  tags: string[];
  createdAt: number;
  updatedAt: number;
}

export interface Bookmark {
  id: string;
  bookId: string;
  page: number;
  label: string;
  createdAt: number;
}

export interface BookMeta {
  id: string;
  title: string;
  fileName: string;
  fileSize: number;
  pageCount: number;
  currentPage: number;
  visitedPages: number[];
  readingSeconds: number;
  coverDataUrl?: string;
  isSample?: boolean;
  addedAt: number;
  lastOpenedAt: number;
}

export interface OutlineNode {
  title: string;
  page: number | null;
  items: OutlineNode[];
}

export interface SearchMatch {
  page: number;
  snippet: string;
  matchIndex: number;
  query: string;
}

export interface UserPreferences {
  theme: ReadingTheme;
  zoom: number;
  sidebarOpen: boolean;
  pomodoroMinutes: number;
  breakMinutes: number;
}

export interface BookExportBundle {
  version: 1;
  exportedAt: string;
  book: Pick<BookMeta, 'title' | 'fileName' | 'pageCount' | 'currentPage' | 'readingSeconds'>;
  highlights: Highlight[];
  notes: PageNote[];
  bookmarks: Bookmark[];
}
