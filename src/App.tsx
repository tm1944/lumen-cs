import React, { useCallback, useEffect, useState } from 'react';
import type { BookMeta, ReadingTheme, UserPreferences } from './types/lumen';
import {
  deleteBook,
  getBookFile,
  listAllBookmarks,
  listAllHighlights,
  listAllNotes,
  listBooks,
  loadPreferences,
  saveBook,
  savePreferences,
} from './db/storage';
import { loadPdfDocument, renderCoverThumbnail } from './utils/pdf';
import { LibraryView } from './components/LibraryView';
import { ReaderWorkspace } from './components/ReaderWorkspace';

interface BookStats {
  highlights: number;
  notes: number;
  bookmarks: number;
}

export const App: React.FC = () => {
  const [prefs, setPrefs] = useState<UserPreferences>(() => loadPreferences());
  const [books, setBooks] = useState<BookMeta[]>([]);
  const [statsByBook, setStatsByBook] = useState<Record<string, BookStats>>({});
  const [activeBook, setActiveBook] = useState<{ meta: BookMeta; data: ArrayBuffer } | null>(null);
  const [importing, setImporting] = useState(false);

  // Sync reading theme attribute on <html>
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', prefs.theme);
    savePreferences(prefs);
  }, [prefs]);

  const refreshLibrary = useCallback(async () => {
    const [allBooks, allHls, allNotes, allBms] = await Promise.all([
      listBooks(),
      listAllHighlights(),
      listAllNotes(),
      listAllBookmarks(),
    ]);

    const stats: Record<string, BookStats> = {};
    for (const b of allBooks) {
      stats[b.id] = { highlights: 0, notes: 0, bookmarks: 0 };
    }
    for (const h of allHls) {
      if (stats[h.bookId]) stats[h.bookId].highlights++;
    }
    for (const n of allNotes) {
      if (stats[n.bookId]) stats[n.bookId].notes++;
    }
    for (const bm of allBms) {
      if (stats[bm.bookId]) stats[bm.bookId].bookmarks++;
    }

    setBooks(allBooks);
    setStatsByBook(stats);
  }, []);

  useEffect(() => {
    void refreshLibrary();
  }, [refreshLibrary]);

  const importBufferAsBook = useCallback(
    async (
      buffer: ArrayBuffer,
      fileName: string,
      opts?: { title?: string; isSample?: boolean; openImmediately?: boolean }
    ) => {
      const pdfDoc = await loadPdfDocument(buffer);
      const pageCount = pdfDoc.numPages;
      const coverDataUrl = await renderCoverThumbnail(pdfDoc);
      await pdfDoc.destroy();

      const now = Date.now();
      const title =
        opts?.title ??
        fileName.replace(/\.pdf$/i, '').replace(/[_-]+/g, ' ').trim();

      const meta: BookMeta = {
        id: crypto.randomUUID(),
        title: title || 'Untitled Textbook',
        fileName,
        fileSize: buffer.byteLength,
        pageCount,
        currentPage: 1,
        visitedPages: [1],
        readingSeconds: 0,
        coverDataUrl,
        isSample: opts?.isSample,
        addedAt: now,
        lastOpenedAt: now,
      };

      await saveBook(meta, buffer);
      await refreshLibrary();

      if (opts?.openImmediately) {
        setActiveBook({ meta, data: buffer });
      }
    },
    [refreshLibrary]
  );

  const handleImportFiles = useCallback(
    async (files: FileList) => {
      setImporting(true);
      try {
        const pdfFiles = Array.from(files).filter(
          (f) => f.type === 'application/pdf' || f.name.toLowerCase().endsWith('.pdf')
        );
        for (let i = 0; i < pdfFiles.length; i++) {
          const file = pdfFiles[i];
          const buffer = await file.arrayBuffer();
          await importBufferAsBook(buffer, file.name, {
            openImmediately: pdfFiles.length === 1,
          });
        }
      } finally {
        setImporting(false);
      }
    },
    [importBufferAsBook]
  );

  const handleOpenBook = useCallback(async (bookId: string) => {
    const meta = books.find((b) => b.id === bookId);
    if (!meta) return;
    const data = await getBookFile(bookId);
    if (!data) return;

    const updated: BookMeta = { ...meta, lastOpenedAt: Date.now() };
    await saveBook(updated);
    setActiveBook({ meta: updated, data });
  }, [books]);

  const handleOpenSampleTextbook = useCallback(async () => {
    const existingSample = books.find((b) => b.isSample);
    if (existingSample) {
      await handleOpenBook(existingSample.id);
      return;
    }

    setImporting(true);
    try {
      const res = await fetch('/sample-cs-fundamentals.pdf');
      if (!res.ok) throw new Error('Could not fetch sample textbook PDF');
      const buffer = await res.arrayBuffer();
      await importBufferAsBook(buffer, 'sample-cs-fundamentals.pdf', {
        title: 'Fundamentals of Computer Science',
        isSample: true,
        openImmediately: true,
      });
    } finally {
      setImporting(false);
    }
  }, [books, handleOpenBook, importBufferAsBook]);

  const handleDeleteBook = useCallback(
    async (bookId: string) => {
      await deleteBook(bookId);
      await refreshLibrary();
    },
    [refreshLibrary]
  );

  const updateTheme = (theme: ReadingTheme) => setPrefs((p) => ({ ...p, theme }));
  const updateZoom = (zoom: number) => setPrefs((p) => ({ ...p, zoom }));
  const updateSidebarOpen = (sidebarOpen: boolean) => setPrefs((p) => ({ ...p, sidebarOpen }));

  if (activeBook) {
    return (
      <ReaderWorkspace
        book={activeBook.meta}
        pdfData={activeBook.data}
        theme={prefs.theme}
        zoom={prefs.zoom}
        sidebarOpen={prefs.sidebarOpen}
        onThemeChange={updateTheme}
        onZoomChange={updateZoom}
        onSidebarOpenChange={updateSidebarOpen}
        onBookMetaUpdated={(updated) => {
          setActiveBook((prev) => (prev ? { ...prev, meta: updated } : null));
        }}
        onBackToLibrary={() => {
          setActiveBook(null);
          void refreshLibrary();
        }}
      />
    );
  }

  return (
    <LibraryView
      books={books}
      statsByBook={statsByBook}
      theme={prefs.theme}
      onThemeChange={updateTheme}
      onOpenBook={(id) => void handleOpenBook(id)}
      onImportFiles={(files) => void handleImportFiles(files)}
      onOpenSampleTextbook={() => void handleOpenSampleTextbook()}
      onDeleteBook={(id) => void handleDeleteBook(id)}
      importing={importing}
    />
  );
};

export default App;
