import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Bookmark as BookmarkIcon,
  ChevronLeft,
  ChevronRight,
  Download,
  Eye,
  EyeOff,
  Keyboard,
  Moon,
  PanelLeft,
  Pin,
  PinOff,
  Sparkles,
  Sun,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  type BookExportBundle,
  type BookMeta,
  type Bookmark,
  type FlashcardConfidence,
  type Highlight,
  type HighlightCategory,
  type OutlineNode,
  type PageNote,
  type ReadingTheme,
  type SearchMatch,
} from '../types/lumen';
import { extractOutline, loadPdfDocument, searchPdfText, type PdfDocProxy } from '../utils/pdf';
import {
  deleteBookmark,
  deleteHighlight,
  deleteNote,
  listBookmarks,
  listHighlights,
  listNotes,
  saveBook,
  saveBookmark,
  saveHighlight,
  saveNote,
} from '../db/storage';
import { generateStudyGuideMarkdown } from '../utils/markdown';
import { PdfPageView, type TextSelectionDraft } from './PdfPageView';
import { SelectionPopover } from './SelectionPopover';
import { HighlightEditorModal } from './HighlightEditorModal';
import { Sidebar, type SidebarTab } from './Sidebar';
import { FlashcardDeckModal } from './FlashcardDeckModal';
import { PomodoroTimer } from './PomodoroTimer';
import { ShortcutsModal } from './ShortcutsModal';

interface ReaderWorkspaceProps {
  book: BookMeta;
  pdfData: ArrayBuffer;
  theme: ReadingTheme;
  zoom: number;
  sidebarOpen: boolean;
  onThemeChange: (theme: ReadingTheme) => void;
  onZoomChange: (zoom: number) => void;
  onSidebarOpenChange: (open: boolean) => void;
  onBookMetaUpdated: (updated: BookMeta) => void;
  onBackToLibrary: () => void;
}

const THEME_ORDER: ReadingTheme[] = ['light', 'sepia', 'dark', 'midnight'];

export const ReaderWorkspace: React.FC<ReaderWorkspaceProps> = ({
  book,
  pdfData,
  theme,
  zoom,
  sidebarOpen,
  onThemeChange,
  onZoomChange,
  onSidebarOpenChange,
  onBookMetaUpdated,
  onBackToLibrary,
}) => {
  const [pdfDoc, setPdfDoc] = useState<PdfDocProxy | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [outline, setOutline] = useState<OutlineNode[]>([]);

  const [currentPage, setCurrentPage] = useState<number>(Math.max(1, book.currentPage || 1));
  const [pageInput, setPageInput] = useState<string>(String(Math.max(1, book.currentPage || 1)));
  const [peekOriginal, setPeekOriginal] = useState(false);

  // Split-view Pinned Reference Page (CS textbook superpower!)
  const [pinnedPage, setPinnedPage] = useState<number | null>(null);
  const [pinnedZoom, setPinnedZoom] = useState<number>(0.85);

  // Annotations
  const [highlights, setHighlights] = useState<Highlight[]>([]);
  const [notes, setNotes] = useState<PageNote[]>([]);
  const [bookmarks, setBookmarks] = useState<Bookmark[]>([]);

  // Sidebar & Search
  const [sidebarTab, setSidebarTab] = useState<SidebarTab>('toc');
  const [searchQuery, setSearchQuery] = useState('');
  const [searchMatches, setSearchMatches] = useState<SearchMatch[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Popovers & Modals
  const [selectionDraft, setSelectionDraft] = useState<TextSelectionDraft | null>(null);
  const [editingHighlight, setEditingHighlight] = useState<{
    highlight: Highlight;
    tab: 'note' | 'flashcard';
  } | null>(null);
  const [showFlashcards, setShowFlashcards] = useState(false);
  const [showShortcuts, setShowShortcuts] = useState(false);
  const [showExportMenu, setShowExportMenu] = useState(false);

  // Toast feedback
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const bookRef = useRef(book);
  bookRef.current = book;

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2400);
  }, []);

  // Load PDF document & persisted annotations
  useEffect(() => {
    let active = true;
    let loadedDoc: PdfDocProxy | null = null;

    async function init() {
      try {
        setLoadError(null);
        const doc = await loadPdfDocument(pdfData);
        if (!active) {
          doc.destroy();
          return;
        }
        loadedDoc = doc;
        setPdfDoc(doc);

        const [docOutline, hls, nts, bms] = await Promise.all([
          extractOutline(doc),
          listHighlights(book.id),
          listNotes(book.id),
          listBookmarks(book.id),
        ]);
        if (!active) return;

        setOutline(docOutline);
        setHighlights(hls);
        setNotes(nts);
        setBookmarks(bms);
      } catch (err) {
        if (active) {
          setLoadError(err instanceof Error ? err.message : 'Failed to load PDF document.');
        }
      }
    }

    init();

    return () => {
      active = false;
      if (loadedDoc) {
        loadedDoc.destroy();
      }
    };
  }, [book.id, pdfData]);

  // Persist current page & visited pages whenever page changes
  const goToPage = useCallback(
    (target: number) => {
      const total = pdfDoc?.numPages ?? bookRef.current.pageCount;
      const clamped = Math.min(Math.max(1, target), Math.max(1, total));
      setCurrentPage(clamped);
      setPageInput(String(clamped));
      setSelectionDraft(null);

      const b = bookRef.current;
      const visited = b.visitedPages.includes(clamped)
        ? b.visitedPages
        : [...b.visitedPages, clamped];
      const updated: BookMeta = {
        ...b,
        currentPage: clamped,
        visitedPages: visited,
        lastOpenedAt: Date.now(),
      };
      bookRef.current = updated;
      onBookMetaUpdated(updated);
      void saveBook(updated);
    },
    [pdfDoc, onBookMetaUpdated]
  );

  // Reading time tracker (saves every 15s while reader is open)
  useEffect(() => {
    const id = window.setInterval(() => {
      if (document.hidden) return;
      const b = bookRef.current;
      const updated: BookMeta = {
        ...b,
        readingSeconds: b.readingSeconds + 15,
        lastOpenedAt: Date.now(),
      };
      bookRef.current = updated;
      onBookMetaUpdated(updated);
      void saveBook(updated);
    }, 15000);
    return () => window.clearInterval(id);
  }, [onBookMetaUpdated]);

  // Debounced Full-Text Search
  useEffect(() => {
    if (!pdfDoc) return;
    const q = searchQuery.trim();
    if (!q) {
      setSearchMatches([]);
      setIsSearching(false);
      return;
    }

    let cancelled = false;
    setIsSearching(true);
    const timer = window.setTimeout(async () => {
      const results = await searchPdfText(pdfDoc, q);
      if (!cancelled) {
        setSearchMatches(results);
        setIsSearching(false);
      }
    }, 220);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [pdfDoc, searchQuery]);

  // Current page bookmark helper
  const currentBookmark = useMemo(
    () => bookmarks.find((b) => b.page === currentPage),
    [bookmarks, currentPage]
  );

  const toggleCurrentBookmark = useCallback(async () => {
    if (currentBookmark) {
      await deleteBookmark(currentBookmark.id);
      setBookmarks((prev) => prev.filter((b) => b.id !== currentBookmark.id));
      showToast(`Removed bookmark on Page ${currentPage}`);
    } else {
      // Auto-suggest label from PDF outline if available
      const matchingOutline = outline.find((o) => o.page === currentPage);
      const bm: Bookmark = {
        id: crypto.randomUUID(),
        bookId: book.id,
        page: currentPage,
        label: matchingOutline ? matchingOutline.title : `Page ${currentPage}`,
        createdAt: Date.now(),
      };
      await saveBookmark(bm);
      setBookmarks((prev) => [...prev, bm].sort((a, b) => a.page - b.page));
      showToast(`Bookmarked Page ${currentPage}`);
    }
  }, [currentBookmark, currentPage, outline, book.id, showToast]);

  const togglePinCurrentPage = useCallback(() => {
    if (pinnedPage === currentPage) {
      setPinnedPage(null);
      showToast('Closed pinned reference pane');
    } else {
      setPinnedPage(currentPage);
      showToast(`Pinned Page ${currentPage} to side-by-side reference view`);
    }
  }, [pinnedPage, currentPage, showToast]);

  // Highlight creation & editing
  const handleCreateHighlight = useCallback(
    async (category: HighlightCategory, openNote = false, openFlashcard = false) => {
      if (!selectionDraft) return;
      const now = Date.now();
      const hl: Highlight = {
        id: crypto.randomUUID(),
        bookId: book.id,
        page: selectionDraft.page,
        text: selectionDraft.text,
        rects: selectionDraft.rects,
        category,
        createdAt: now,
        updatedAt: now,
      };
      await saveHighlight(hl);
      setHighlights((prev) =>
        [...prev, hl].sort((a, b) => a.page - b.page || a.createdAt - b.createdAt)
      );
      setSelectionDraft(null);
      window.getSelection()?.removeAllRanges();

      if (openNote || openFlashcard) {
        setEditingHighlight({
          highlight: hl,
          tab: openFlashcard ? 'flashcard' : 'note',
        });
      } else {
        showToast('Highlight saved');
      }
    },
    [selectionDraft, book.id, showToast]
  );

  const handleSaveHighlight = useCallback(
    async (updated: Highlight) => {
      await saveHighlight(updated);
      setHighlights((prev) => prev.map((h) => (h.id === updated.id ? updated : h)));
      setEditingHighlight(null);
      showToast('Annotation saved');
    },
    [showToast]
  );

  const handleDeleteHighlight = useCallback(
    async (id: string) => {
      await deleteHighlight(id);
      setHighlights((prev) => prev.filter((h) => h.id !== id));
      setEditingHighlight(null);
      showToast('Highlight deleted');
    },
    [showToast]
  );

  const handleRateFlashcard = useCallback(
    async (highlight: Highlight, confidence: FlashcardConfidence) => {
      if (!highlight.flashcard) return;
      const updated: Highlight = {
        ...highlight,
        flashcard: {
          ...highlight.flashcard,
          confidence,
          reviewCount: highlight.flashcard.reviewCount + 1,
          lastReviewedAt: Date.now(),
        },
        updatedAt: Date.now(),
      };
      await saveHighlight(updated);
      setHighlights((prev) => prev.map((h) => (h.id === updated.id ? updated : h)));
    },
    []
  );

  // Notes CRUD
  const handleSaveNote = useCallback(
    async (note: PageNote) => {
      await saveNote(note);
      setNotes((prev) => {
        const exists = prev.some((n) => n.id === note.id);
        const next = exists ? prev.map((n) => (n.id === note.id ? note : n)) : [note, ...prev];
        return next.sort((a, b) => a.page - b.page || b.updatedAt - a.updatedAt);
      });
      showToast('Study note saved');
    },
    [showToast]
  );

  const handleDeleteNote = useCallback(
    async (id: string) => {
      await deleteNote(id);
      setNotes((prev) => prev.filter((n) => n.id !== id));
      showToast('Note deleted');
    },
    [showToast]
  );

  // Bookmarks CRUD
  const handleSaveBookmark = useCallback(
    async (bm: Bookmark) => {
      await saveBookmark(bm);
      setBookmarks((prev) =>
        prev.map((b) => (b.id === bm.id ? bm : b)).sort((a, b) => a.page - b.page)
      );
    },
    []
  );

  const handleDeleteBookmark = useCallback(
    async (id: string) => {
      await deleteBookmark(id);
      setBookmarks((prev) => prev.filter((b) => b.id !== id));
      showToast('Bookmark removed');
    },
    [showToast]
  );

  // Export Study Guide
  const downloadFile = (filename: string, content: string, mime: string) => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportMarkdown = () => {
    const md = generateStudyGuideMarkdown(bookRef.current, highlights, notes, bookmarks);
    const slug = book.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    downloadFile(`${slug || 'lumen'}-study-guide.md`, md, 'text/markdown;charset=utf-8');
    setShowExportMenu(false);
    showToast('Exported Markdown Study Guide');
  };

  const handleExportJson = () => {
    const bundle: BookExportBundle = {
      version: 1,
      exportedAt: new Date().toISOString(),
      book: {
        title: bookRef.current.title,
        fileName: bookRef.current.fileName,
        pageCount: bookRef.current.pageCount,
        currentPage: bookRef.current.currentPage,
        readingSeconds: bookRef.current.readingSeconds,
      },
      highlights,
      notes,
      bookmarks,
    };
    const slug = book.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    downloadFile(
      `${slug || 'lumen'}-annotations.json`,
      JSON.stringify(bundle, null, 2),
      'application/json'
    );
    setShowExportMenu(false);
    showToast('Exported JSON Backup');
  };

  // Keyboard-first navigation
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable);

      if (e.key === 'Escape') {
        setSelectionDraft(null);
        setShowExportMenu(false);
        setShowShortcuts(false);
        return;
      }

      if (isTyping || editingHighlight || showFlashcards) return;

      if (e.key === 'ArrowRight' || e.key === 'j') {
        e.preventDefault();
        goToPage(currentPage + 1);
      } else if (e.key === 'ArrowLeft' || e.key === 'k') {
        e.preventDefault();
        goToPage(currentPage - 1);
      } else if (e.key === '+' || e.key === '=') {
        e.preventDefault();
        onZoomChange(Math.min(2.4, Number((zoom + 0.15).toFixed(2))));
      } else if (e.key === '-') {
        e.preventDefault();
        onZoomChange(Math.max(0.6, Number((zoom - 0.15).toFixed(2))));
      } else if (e.key === '0') {
        e.preventDefault();
        onZoomChange(1.15);
      } else if (e.key === 'd') {
        e.preventDefault();
        const nextIdx = (THEME_ORDER.indexOf(theme) + 1) % THEME_ORDER.length;
        onThemeChange(THEME_ORDER[nextIdx]);
        showToast(`Theme: ${THEME_ORDER[nextIdx]}`);
      } else if (e.key === 'o') {
        e.preventDefault();
        setPeekOriginal((v) => !v);
      } else if (e.key === 'b') {
        e.preventDefault();
        void toggleCurrentBookmark();
      } else if (e.key === 'p') {
        e.preventDefault();
        togglePinCurrentPage();
      } else if (e.key === 's') {
        e.preventDefault();
        onSidebarOpenChange(!sidebarOpen);
      } else if (e.key === 'n') {
        e.preventDefault();
        onSidebarOpenChange(true);
        setSidebarTab('notes');
      } else if (e.key === '/') {
        e.preventDefault();
        onSidebarOpenChange(true);
        setSidebarTab('search');
        setTimeout(() => searchInputRef.current?.focus(), 50);
      } else if (e.key === '?') {
        e.preventDefault();
        setShowShortcuts((v) => !v);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    currentPage,
    zoom,
    theme,
    sidebarOpen,
    editingHighlight,
    showFlashcards,
    goToPage,
    onZoomChange,
    onThemeChange,
    onSidebarOpenChange,
    toggleCurrentBookmark,
    togglePinCurrentPage,
    showToast,
  ]);

  const pageHighlights = useMemo(
    () => highlights.filter((h) => h.page === currentPage),
    [highlights, currentPage]
  );

  const pinnedPageHighlights = useMemo(
    () => (pinnedPage ? highlights.filter((h) => h.page === pinnedPage) : []),
    [highlights, pinnedPage]
  );

  const flashcardCount = useMemo(
    () => highlights.filter((h) => Boolean(h.flashcard)).length,
    [highlights]
  );

  const totalPages = pdfDoc?.numPages ?? book.pageCount;

  return (
    <div className="flex h-full flex-col overflow-hidden bg-[var(--lumen-bg)] text-[var(--lumen-text)]">
      {/* Top Toolbar */}
      <header className="z-30 flex h-13 shrink-0 items-center justify-between gap-2 border-b border-[var(--lumen-border)] bg-[var(--lumen-surface)] px-3">
        {/* Left: Back, Sidebar toggle, Title */}
        <div className="flex min-w-0 items-center gap-1.5">
          <button
            type="button"
            onClick={onBackToLibrary}
            title="Back to Library"
            className="flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-medium text-[var(--lumen-text-muted)] hover:bg-[var(--lumen-surface-elevated)] hover:text-[var(--lumen-text)]"
          >
            <ArrowLeft className="h-4 w-4" />
            <span className="hidden md:inline">Shelf</span>
          </button>

          <button
            type="button"
            onClick={() => onSidebarOpenChange(!sidebarOpen)}
            title="Toggle study sidebar (S)"
            className={`rounded-lg p-1.5 transition-colors ${
              sidebarOpen
                ? 'bg-[var(--lumen-surface-elevated)] text-[var(--lumen-text)]'
                : 'text-[var(--lumen-text-muted)] hover:bg-[var(--lumen-surface-elevated)] hover:text-[var(--lumen-text)]'
            }`}
          >
            <PanelLeft className="h-4 w-4" />
          </button>

          <div className="mx-1 h-4 w-px bg-[var(--lumen-border)]" />

          <h1 className="max-w-[160px] truncate text-xs font-semibold text-[var(--lumen-text)] lg:max-w-[240px]">
            {book.title}
          </h1>
        </div>

        {/* Center: Page Stepper & Zoom */}
        <div className="flex items-center gap-1.5">
          <div className="flex items-center rounded-lg border border-[var(--lumen-border)] bg-[var(--lumen-surface-elevated)] p-0.5">
            <button
              type="button"
              disabled={currentPage <= 1}
              onClick={() => goToPage(currentPage - 1)}
              title="Previous page (← or K)"
              className="rounded-md p-1 text-[var(--lumen-text-muted)] hover:bg-[var(--lumen-surface)] hover:text-[var(--lumen-text)] disabled:opacity-35"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                const parsed = Number.parseInt(pageInput, 10);
                if (!Number.isNaN(parsed)) goToPage(parsed);
              }}
              className="flex items-center gap-1 px-1.5 text-xs"
            >
              <input
                type="text"
                aria-label="Current page number"
                value={pageInput}
                onChange={(e) => setPageInput(e.target.value)}
                onBlur={() => setPageInput(String(currentPage))}
                className="w-9 rounded bg-transparent text-center font-mono text-xs font-semibold text-[var(--lumen-text)] focus:bg-[var(--lumen-surface)] focus:outline-none"
              />
              <span className="font-mono text-[11px] text-[var(--lumen-text-muted)]">
                / {totalPages}
              </span>
            </form>

            <button
              type="button"
              disabled={currentPage >= totalPages}
              onClick={() => goToPage(currentPage + 1)}
              title="Next page (→ or J)"
              className="rounded-md p-1 text-[var(--lumen-text-muted)] hover:bg-[var(--lumen-surface)] hover:text-[var(--lumen-text)] disabled:opacity-35"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="hidden items-center rounded-lg border border-[var(--lumen-border)] bg-[var(--lumen-surface-elevated)] p-0.5 sm:flex">
            <button
              type="button"
              onClick={() => onZoomChange(Math.max(0.6, Number((zoom - 0.15).toFixed(2))))}
              title="Zoom out (-)"
              className="rounded-md p-1 text-[var(--lumen-text-muted)] hover:bg-[var(--lumen-surface)] hover:text-[var(--lumen-text)]"
            >
              <ZoomOut className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onZoomChange(1.15)}
              title="Reset zoom (0)"
              className="px-1.5 font-mono text-[11px] text-[var(--lumen-text-muted)] hover:text-[var(--lumen-text)]"
            >
              {Math.round(zoom * 100)}%
            </button>
            <button
              type="button"
              onClick={() => onZoomChange(Math.min(2.4, Number((zoom + 0.15).toFixed(2))))}
              title="Zoom in (+)"
              className="rounded-md p-1 text-[var(--lumen-text-muted)] hover:bg-[var(--lumen-surface)] hover:text-[var(--lumen-text)]"
            >
              <ZoomIn className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Right: Bookmark, Split Pin, Peek Original, Theme, Flashcards, Pomodoro, Export, Shortcuts */}
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => void toggleCurrentBookmark()}
            title={currentBookmark ? 'Remove bookmark (B)' : 'Bookmark this page (B)'}
            className={`rounded-lg p-1.5 transition-colors ${
              currentBookmark
                ? 'bg-amber-500/15 text-amber-400'
                : 'text-[var(--lumen-text-muted)] hover:bg-[var(--lumen-surface-elevated)] hover:text-[var(--lumen-text)]'
            }`}
          >
            <BookmarkIcon
              className={`h-4 w-4 ${currentBookmark ? 'fill-amber-400' : ''}`}
            />
          </button>

          <button
            type="button"
            onClick={togglePinCurrentPage}
            title="Pin current page to side-by-side reference view (P)"
            className={`flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-medium transition-colors ${
              pinnedPage !== null
                ? 'bg-blue-500/15 text-blue-400'
                : 'text-[var(--lumen-text-muted)] hover:bg-[var(--lumen-surface-elevated)] hover:text-[var(--lumen-text)]'
            }`}
          >
            {pinnedPage !== null ? <PinOff className="h-3.5 w-3.5" /> : <Pin className="h-3.5 w-3.5" />}
            <span className="hidden xl:inline">
              {pinnedPage !== null ? `Pinned p.${pinnedPage}` : 'Pin Ref'}
            </span>
          </button>

          {(theme === 'dark' || theme === 'midnight') && (
            <button
              type="button"
              onClick={() => setPeekOriginal((v) => !v)}
              title="Peek original un-inverted colors for diagrams & figures (O)"
              className={`rounded-lg p-1.5 transition-colors ${
                peekOriginal
                  ? 'bg-amber-500/15 text-amber-400'
                  : 'text-[var(--lumen-text-muted)] hover:bg-[var(--lumen-surface-elevated)] hover:text-[var(--lumen-text)]'
              }`}
            >
              {peekOriginal ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
            </button>
          )}

          {/* Reading Theme Cycle */}
          <button
            type="button"
            onClick={() => {
              const next = THEME_ORDER[(THEME_ORDER.indexOf(theme) + 1) % THEME_ORDER.length];
              onThemeChange(next);
              showToast(`Reading theme: ${next}`);
            }}
            title={`Reading theme: ${theme} (Press D to cycle)`}
            className="flex items-center gap-1 rounded-lg border border-[var(--lumen-border)] bg-[var(--lumen-surface-elevated)] px-2 py-1 text-xs font-medium capitalize text-[var(--lumen-text)] hover:border-[var(--lumen-accent)]/50"
          >
            {theme === 'light' || theme === 'sepia' ? (
              <Sun className="h-3.5 w-3.5 text-amber-400" />
            ) : (
              <Moon className="h-3.5 w-3.5 text-amber-400" />
            )}
            <span className="hidden lg:inline">{theme}</span>
          </button>

          {/* Active Recall Flashcards */}
          <button
            type="button"
            onClick={() => setShowFlashcards(true)}
            title="Active Recall Flashcard Deck"
            className="relative flex items-center gap-1 rounded-lg border border-[var(--lumen-border)] bg-[var(--lumen-surface-elevated)] px-2 py-1 text-xs font-medium text-[var(--lumen-text)] hover:border-amber-500/50"
          >
            <Sparkles className="h-3.5 w-3.5 text-amber-400" />
            <span className="hidden xl:inline">Cards</span>
            {flashcardCount > 0 && (
              <span className="rounded-full bg-amber-500 px-1.5 text-[10px] font-bold text-slate-950">
                {flashcardCount}
              </span>
            )}
          </button>

          <div className="hidden lg:block">
            <PomodoroTimer />
          </div>

          {/* Export dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setShowExportMenu((v) => !v)}
              title="Export study guide"
              className="rounded-lg p-1.5 text-[var(--lumen-text-muted)] hover:bg-[var(--lumen-surface-elevated)] hover:text-[var(--lumen-text)]"
            >
              <Download className="h-4 w-4" />
            </button>
            {showExportMenu && (
              <div className="absolute right-0 top-9 z-50 w-52 overflow-hidden rounded-xl border border-[var(--lumen-border)] bg-[var(--lumen-surface)] py-1 shadow-2xl">
                <button
                  type="button"
                  onClick={handleExportMarkdown}
                  className="block w-full px-3.5 py-2 text-left text-xs text-[var(--lumen-text)] hover:bg-[var(--lumen-surface-elevated)]"
                >
                  <div className="font-semibold">Export Markdown Study Guide</div>
                  <div className="text-[10px] text-[var(--lumen-text-muted)]">
                    Obsidian / Notion / GitHub ready
                  </div>
                </button>
                <button
                  type="button"
                  onClick={handleExportJson}
                  className="block w-full px-3.5 py-2 text-left text-xs text-[var(--lumen-text)] hover:bg-[var(--lumen-surface-elevated)]"
                >
                  <div className="font-semibold">Export JSON Backup</div>
                  <div className="text-[10px] text-[var(--lumen-text-muted)]">
                    Highlights, notes &amp; bookmarks
                  </div>
                </button>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => setShowShortcuts(true)}
            title="Keyboard shortcuts (?)"
            className="rounded-lg p-1.5 text-[var(--lumen-text-muted)] hover:bg-[var(--lumen-surface-elevated)] hover:text-[var(--lumen-text)]"
          >
            <Keyboard className="h-4 w-4" />
          </button>
        </div>
      </header>

      {/* Body: Sidebar + Main Reader + Optional Pinned Reference Pane */}
      <div className="flex min-h-0 flex-1 overflow-hidden">
        {sidebarOpen && (
          <Sidebar
            activeTab={sidebarTab}
            onTabChange={setSidebarTab}
            currentPage={currentPage}
            pageCount={totalPages}
            outline={outline}
            highlights={highlights}
            notes={notes}
            bookmarks={bookmarks}
            searchQuery={searchQuery}
            searchMatches={searchMatches}
            isSearching={isSearching}
            onSearchChange={setSearchQuery}
            onJumpToPage={goToPage}
            onEditHighlight={(hl) => setEditingHighlight({ highlight: hl, tab: 'note' })}
            onDeleteHighlight={handleDeleteHighlight}
            onSaveNote={handleSaveNote}
            onDeleteNote={handleDeleteNote}
            onSaveBookmark={handleSaveBookmark}
            onDeleteBookmark={handleDeleteBookmark}
            bookId={book.id}
            searchInputRef={searchInputRef}
          />
        )}

        {/* Main PDF Canvas Viewport */}
        <main
          onClick={() => {
            if (showExportMenu) setShowExportMenu(false);
          }}
          className="relative flex-1 overflow-auto bg-[var(--lumen-canvas-bg)] p-6"
        >
          {loadError ? (
            <div className="mx-auto mt-16 max-w-md rounded-2xl border border-rose-500/30 bg-rose-500/10 p-6 text-center">
              <p className="text-sm font-semibold text-rose-400">Could not open PDF</p>
              <p className="mt-1 text-xs text-[var(--lumen-text-muted)]">{loadError}</p>
            </div>
          ) : !pdfDoc ? (
            <div className="flex h-full items-center justify-center">
              <div className="flex items-center gap-2.5 text-xs text-[var(--lumen-text-muted)]">
                <div className="h-4 w-4 animate-spin rounded-full border-2 border-amber-400 border-t-transparent" />
                Loading textbook…
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-4 pb-12">
              <PdfPageView
                pdfDoc={pdfDoc}
                pageNumber={currentPage}
                scale={zoom}
                theme={theme}
                peekOriginal={peekOriginal}
                highlights={pageHighlights}
                activeHighlightId={editingHighlight?.highlight.id ?? null}
                onTextSelected={setSelectionDraft}
                onHighlightClick={(hl) => setEditingHighlight({ highlight: hl, tab: 'note' })}
              />

              {/* Subtle bottom page bar */}
              <div className="flex items-center gap-3 text-[11px] text-[var(--lumen-text-muted)]">
                <button
                  type="button"
                  disabled={currentPage <= 1}
                  onClick={() => goToPage(currentPage - 1)}
                  className="rounded-lg border border-[var(--lumen-border)] bg-[var(--lumen-surface)] px-3 py-1 hover:text-[var(--lumen-text)] disabled:opacity-40"
                >
                  ← Prev Page
                </button>
                <span className="font-mono">
                  Page {currentPage} of {totalPages}
                </span>
                <button
                  type="button"
                  disabled={currentPage >= totalPages}
                  onClick={() => goToPage(currentPage + 1)}
                  className="rounded-lg border border-[var(--lumen-border)] bg-[var(--lumen-surface)] px-3 py-1 hover:text-[var(--lumen-text)] disabled:opacity-40"
                >
                  Next Page →
                </button>
              </div>
            </div>
          )}
        </main>

        {/* Split-View Pinned Reference Page Pane */}
        {pinnedPage !== null && pdfDoc && (
          <aside className="flex w-[42%] max-w-[560px] min-w-[320px] shrink-0 flex-col border-l border-[var(--lumen-border)] bg-[var(--lumen-surface)]">
            <div className="flex items-center justify-between border-b border-[var(--lumen-border)] px-3 py-2">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-blue-400">
                <Pin className="h-3.5 w-3.5" />
                <span>Reference Page {pinnedPage}</span>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  disabled={pinnedPage <= 1}
                  onClick={() => setPinnedPage((p) => (p ? Math.max(1, p - 1) : 1))}
                  className="rounded p-1 text-[var(--lumen-text-muted)] hover:bg-[var(--lumen-surface-elevated)] disabled:opacity-35"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  disabled={pinnedPage >= totalPages}
                  onClick={() => setPinnedPage((p) => (p ? Math.min(totalPages, p + 1) : 1))}
                  className="rounded p-1 text-[var(--lumen-text-muted)] hover:bg-[var(--lumen-surface-elevated)] disabled:opacity-35"
                >
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setPinnedZoom((z) => Math.max(0.55, Number((z - 0.1).toFixed(2))))}
                  className="rounded p-1 text-[var(--lumen-text-muted)] hover:bg-[var(--lumen-surface-elevated)]"
                >
                  <ZoomOut className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setPinnedZoom((z) => Math.min(1.6, Number((z + 0.1).toFixed(2))))}
                  className="rounded p-1 text-[var(--lumen-text-muted)] hover:bg-[var(--lumen-surface-elevated)]"
                >
                  <ZoomIn className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setPinnedPage(null)}
                  title="Close reference pane"
                  className="rounded p-1 text-[var(--lumen-text-muted)] hover:bg-[var(--lumen-surface-elevated)] hover:text-[var(--lumen-text)]"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-auto bg-[var(--lumen-canvas-bg)] p-4">
              <PdfPageView
                pdfDoc={pdfDoc}
                pageNumber={pinnedPage}
                scale={pinnedZoom}
                theme={theme}
                peekOriginal={peekOriginal}
                highlights={pinnedPageHighlights}
                activeHighlightId={null}
                compact
              />
            </div>
          </aside>
        )}
      </div>

      {/* Text Selection Floating Highlight Toolbar */}
      {selectionDraft && (
        <SelectionPopover
          draft={selectionDraft}
          onHighlight={(cat, openNote, openCard) =>
            void handleCreateHighlight(cat, openNote, openCard)
          }
          onCopy={() => {
            void navigator.clipboard?.writeText(selectionDraft.text);
            setSelectionDraft(null);
            window.getSelection()?.removeAllRanges();
            showToast('Copied selection to clipboard');
          }}
          onClose={() => {
            setSelectionDraft(null);
            window.getSelection()?.removeAllRanges();
          }}
        />
      )}

      {/* Highlight / Note / Flashcard Editor Modal */}
      {editingHighlight && (
        <HighlightEditorModal
          highlight={editingHighlight.highlight}
          initialTab={editingHighlight.tab}
          onSave={handleSaveHighlight}
          onDelete={handleDeleteHighlight}
          onClose={() => setEditingHighlight(null)}
        />
      )}

      {/* Active Recall Flashcards Modal */}
      {showFlashcards && (
        <FlashcardDeckModal
          highlights={highlights}
          onRateCard={handleRateFlashcard}
          onJumpToPage={goToPage}
          onClose={() => setShowFlashcards(false)}
        />
      )}

      {/* Keyboard Shortcuts Modal */}
      {showShortcuts && <ShortcutsModal onClose={() => setShowShortcuts(false)} />}

      {/* Subtle Toast */}
      {toast && (
        <div className="pointer-events-none fixed bottom-5 left-1/2 z-50 -translate-x-1/2 rounded-full border border-[var(--lumen-border)] bg-[var(--lumen-surface)] px-4 py-1.5 text-xs font-medium text-[var(--lumen-text)] shadow-xl">
          {toast}
        </div>
      )}
    </div>
  );
};
