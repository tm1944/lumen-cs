import React, { useRef, useState } from 'react';
import {
  Bookmark,
  BookOpen,
  Clock,
  FileText,
  Highlighter,
  Moon,
  Sparkles,
  Sun,
  Trash2,
  Upload,
} from 'lucide-react';
import type { BookMeta, ReadingTheme } from '../types/lumen';
import { formatDuration } from '../utils/markdown';

interface BookStats {
  highlights: number;
  notes: number;
  bookmarks: number;
}

interface LibraryViewProps {
  books: BookMeta[];
  statsByBook: Record<string, BookStats>;
  theme: ReadingTheme;
  onThemeChange: (theme: ReadingTheme) => void;
  onOpenBook: (bookId: string) => void;
  onImportFiles: (files: FileList) => void;
  onOpenSampleTextbook: () => void;
  onDeleteBook: (bookId: string) => void;
  importing: boolean;
}

const THEMES: { id: ReadingTheme; label: string }[] = [
  { id: 'light', label: 'Light' },
  { id: 'sepia', label: 'Sepia' },
  { id: 'dark', label: 'Dark' },
  { id: 'midnight', label: 'Midnight' },
];

export const LibraryView: React.FC<LibraryViewProps> = ({
  books,
  statsByBook,
  theme,
  onThemeChange,
  onOpenBook,
  onImportFiles,
  onOpenSampleTextbook,
  onDeleteBook,
  importing,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    if (e.dataTransfer.files?.length) {
      onImportFiles(e.dataTransfer.files);
    }
  };

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={handleDrop}
      className="flex min-h-full flex-col bg-[var(--lumen-bg)] text-[var(--lumen-text)]"
    >
      {/* Top Bar */}
      <header className="sticky top-0 z-20 flex items-center justify-between border-b border-[var(--lumen-border)] bg-[var(--lumen-surface)]/90 px-6 py-3.5 backdrop-blur-md">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-500/15 ring-1 ring-amber-500/30">
            <BookOpen className="h-5 w-5 text-amber-400" />
          </div>
          <div>
            <h1 className="text-base font-bold tracking-tight">Lumen</h1>
            <p className="text-[11px] text-[var(--lumen-text-muted)]">
              CS Textbook PDF Reader &amp; Study Workspace
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {/* Reading Theme Switcher */}
          <div className="flex items-center rounded-xl border border-[var(--lumen-border)] bg-[var(--lumen-surface-elevated)] p-0.5">
            {THEMES.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => onThemeChange(t.id)}
                className={`flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium transition-colors ${
                  theme === t.id
                    ? 'bg-amber-500 text-slate-950 shadow-xs'
                    : 'text-[var(--lumen-text-muted)] hover:text-[var(--lumen-text)]'
                }`}
              >
                {t.id === 'light' || t.id === 'sepia' ? (
                  <Sun className="h-3 w-3" />
                ) : (
                  <Moon className="h-3 w-3" />
                )}
                <span className="hidden sm:inline">{t.label}</span>
              </button>
            ))}
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="application/pdf"
            multiple
            className="hidden"
            onChange={(e) => {
              if (e.target.files?.length) {
                onImportFiles(e.target.files);
                e.target.value = '';
              }
            }}
          />

          <button
            type="button"
            disabled={importing}
            onClick={() => fileInputRef.current?.click()}
            className="flex items-center gap-1.5 rounded-xl bg-amber-500 px-3.5 py-2 text-xs font-semibold text-slate-950 shadow-sm transition-colors hover:bg-amber-400 disabled:opacity-60"
          >
            <Upload className="h-3.5 w-3.5" />
            {importing ? 'Importing…' : 'Open PDF'}
          </button>
        </div>
      </header>

      {/* Main Shelf */}
      <main className="mx-auto w-full max-w-6xl flex-1 px-6 py-8">
        {/* Drop Zone / Hero Banner */}
        <div
          className={`mb-8 rounded-2xl border-2 border-dashed p-6 transition-all ${
            dragging
              ? 'border-amber-400 bg-amber-500/10'
              : 'border-[var(--lumen-border)] bg-[var(--lumen-surface)]'
          }`}
        >
          <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-amber-400">
                <Sparkles className="h-3 w-3" /> Built for Learning CS Fundamentals
              </div>
              <h2 className="text-lg font-bold tracking-tight">
                Drop your textbooks here — CLRS, OSTEP, SICP, CS:APP, DDIA
              </h2>
              <p className="max-w-2xl text-xs leading-relaxed text-[var(--lumen-text-muted)]">
                Smart dark &amp; midnight PDF reading, 5 semantic CS highlight categories, Markdown
                + KaTeX math notes, bookmarks, split-view theorem pinning, active-recall flashcards,
                and 100% local IndexedDB storage.
              </p>
            </div>

            <div className="flex shrink-0 flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={importing}
                onClick={onOpenSampleTextbook}
                className="flex items-center gap-1.5 rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-2 text-xs font-semibold text-amber-400 transition-colors hover:bg-amber-500/20 disabled:opacity-60"
              >
                <BookOpen className="h-3.5 w-3.5" />
                Open Sample CS Textbook
              </button>
              <button
                type="button"
                disabled={importing}
                onClick={() => fileInputRef.current?.click()}
                className="flex items-center gap-1.5 rounded-xl border border-[var(--lumen-border)] bg-[var(--lumen-surface-elevated)] px-4 py-2 text-xs font-medium text-[var(--lumen-text)] hover:border-[var(--lumen-accent)]/50"
              >
                <Upload className="h-3.5 w-3.5" />
                Import Local PDF
              </button>
            </div>
          </div>
        </div>

        {/* Books Grid */}
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--lumen-text-muted)]">
            Your Study Shelf ({books.length})
          </h3>
        </div>

        {books.length === 0 ? (
          <div className="rounded-2xl border border-[var(--lumen-border)] bg-[var(--lumen-surface)] py-14 text-center">
            <BookOpen className="mx-auto mb-3 h-10 w-10 text-[var(--lumen-text-muted)]/40" />
            <p className="text-sm font-medium text-[var(--lumen-text)]">Your shelf is empty</p>
            <p className="mt-1 text-xs text-[var(--lumen-text-muted)]">
              Drag &amp; drop a PDF textbook anywhere on this page, or click{' '}
              <strong className="text-amber-400">Open Sample CS Textbook</strong> above to explore
              Lumen right away.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {books.map((book) => {
              const stats = statsByBook[book.id] ?? { highlights: 0, notes: 0, bookmarks: 0 };
              const progressPct =
                book.pageCount > 0
                  ? Math.min(100, Math.round((book.visitedPages.length / book.pageCount) * 100))
                  : 0;

              return (
                <div
                  key={book.id}
                  onClick={() => onOpenBook(book.id)}
                  className="group relative flex cursor-pointer flex-col overflow-hidden rounded-2xl border border-[var(--lumen-border)] bg-[var(--lumen-surface)] transition-all hover:-translate-y-0.5 hover:border-amber-500/50 hover:shadow-xl"
                >
                  {/* Cover Thumbnail */}
                  <div className="relative flex h-44 items-center justify-center overflow-hidden bg-[var(--lumen-surface-elevated)] p-3">
                    {book.coverDataUrl ? (
                      <img
                        src={book.coverDataUrl}
                        alt={book.title}
                        className={`h-full w-auto rounded shadow-md transition-transform duration-300 group-hover:scale-103 ${
                          theme === 'dark' || theme === 'midnight'
                            ? 'brightness-90 contrast-105'
                            : ''
                        }`}
                      />
                    ) : (
                      <BookOpen className="h-12 w-12 text-[var(--lumen-text-muted)]/40" />
                    )}

                    {book.isSample && (
                      <span className="absolute left-3 top-3 rounded-full bg-amber-500/90 px-2 py-0.5 text-[10px] font-bold text-slate-950">
                        Sample Textbook
                      </span>
                    )}

                    <button
                      type="button"
                      title="Remove from library"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeleteBook(book.id);
                      }}
                      className="absolute right-2.5 top-2.5 rounded-lg bg-black/50 p-1.5 text-white/80 opacity-0 backdrop-blur-xs transition-opacity hover:bg-rose-600 hover:text-white group-hover:opacity-100"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  {/* Metadata */}
                  <div className="flex flex-1 flex-col justify-between p-4">
                    <div>
                      <h4 className="line-clamp-2 text-sm font-semibold leading-snug text-[var(--lumen-text)]">
                        {book.title}
                      </h4>
                      <p className="mt-1 text-[11px] text-[var(--lumen-text-muted)]">
                        Page {book.currentPage} of {book.pageCount} · {progressPct}% explored
                      </p>
                    </div>

                    <div className="mt-3 space-y-2.5">
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--lumen-surface-elevated)]">
                        <div
                          className="h-full rounded-full bg-amber-500 transition-all"
                          style={{ width: `${progressPct}%` }}
                        />
                      </div>

                      <div className="flex items-center justify-between text-[11px] text-[var(--lumen-text-muted)]">
                        <div className="flex items-center gap-3">
                          <span className="flex items-center gap-1" title="Highlights">
                            <Highlighter className="h-3 w-3 text-amber-400" />
                            {stats.highlights}
                          </span>
                          <span className="flex items-center gap-1" title="Notes">
                            <FileText className="h-3 w-3 text-blue-400" />
                            {stats.notes}
                          </span>
                          <span className="flex items-center gap-1" title="Bookmarks">
                            <Bookmark className="h-3 w-3 text-emerald-400" />
                            {stats.bookmarks}
                          </span>
                        </div>
                        <span className="flex items-center gap-1" title="Study time">
                          <Clock className="h-3 w-3" />
                          {formatDuration(book.readingSeconds)}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
};
