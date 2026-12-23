import React, { useMemo, useState } from 'react';
import {
  Bookmark as BookmarkIcon,
  BookOpen,
  Code2,
  Eye,
  FileText,
  Highlighter,
  Pencil,
  Plus,
  Search,
  Sigma,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  CATEGORY_LIST,
  HIGHLIGHT_CATEGORIES,
  type Bookmark,
  type Highlight,
  type HighlightCategory,
  type OutlineNode,
  type PageNote,
  type SearchMatch,
} from '../types/lumen';
import { renderMarkdownWithMath } from '../utils/markdown';

export type SidebarTab = 'toc' | 'highlights' | 'notes' | 'bookmarks' | 'search';

interface SidebarProps {
  activeTab: SidebarTab;
  onTabChange: (tab: SidebarTab) => void;
  currentPage: number;
  pageCount: number;
  outline: OutlineNode[];
  highlights: Highlight[];
  notes: PageNote[];
  bookmarks: Bookmark[];
  searchQuery: string;
  searchMatches: SearchMatch[];
  isSearching: boolean;
  onSearchChange: (q: string) => void;
  onJumpToPage: (page: number) => void;
  onEditHighlight: (hl: Highlight) => void;
  onDeleteHighlight: (id: string) => void;
  onSaveNote: (note: PageNote) => void;
  onDeleteNote: (id: string) => void;
  onSaveBookmark: (bm: Bookmark) => void;
  onDeleteBookmark: (id: string) => void;
  bookId: string;
  searchInputRef?: React.RefObject<HTMLInputElement | null>;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  onTabChange,
  currentPage,
  pageCount,
  outline,
  highlights,
  notes,
  bookmarks,
  searchQuery,
  searchMatches,
  isSearching,
  onSearchChange,
  onJumpToPage,
  onEditHighlight,
  onDeleteHighlight,
  onSaveNote,
  onDeleteNote,
  onSaveBookmark,
  onDeleteBookmark,
  bookId,
  searchInputRef,
}) => {
  const [categoryFilter, setCategoryFilter] = useState<HighlightCategory | 'all'>('all');
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [noteTitle, setNoteTitle] = useState('');
  const [noteContent, setNoteContent] = useState('');
  const [noteTags, setNoteTags] = useState('');
  const [notePreview, setNotePreview] = useState(false);
  const [showNewNoteForm, setShowNewNoteForm] = useState(false);

  const [editingBmId, setEditingBmId] = useState<string | null>(null);
  const [bmLabelDraft, setBmLabelDraft] = useState('');

  const filteredHighlights = useMemo(() => {
    if (categoryFilter === 'all') return highlights;
    return highlights.filter((h) => h.category === categoryFilter);
  }, [highlights, categoryFilter]);

  const startNewNote = () => {
    setEditingNoteId(null);
    setNoteTitle(`Page ${currentPage} Notes`);
    setNoteContent('');
    setNoteTags('');
    setNotePreview(false);
    setShowNewNoteForm(true);
  };

  const startEditNote = (note: PageNote) => {
    setEditingNoteId(note.id);
    setNoteTitle(note.title);
    setNoteContent(note.content);
    setNoteTags(note.tags.join(', '));
    setNotePreview(false);
    setShowNewNoteForm(true);
  };

  const handleNoteSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteContent.trim() && !noteTitle.trim()) return;
    const now = Date.now();
    const existing = notes.find((n) => n.id === editingNoteId);
    const parsedTags = noteTags
      .split(',')
      .map((t) => t.trim().replace(/^#/, ''))
      .filter(Boolean);

    onSaveNote({
      id: existing?.id ?? crypto.randomUUID(),
      bookId,
      page: existing?.page ?? currentPage,
      title: noteTitle.trim() || `Page ${currentPage} Note`,
      content: noteContent.trim(),
      tags: parsedTags,
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
    });
    setShowNewNoteForm(false);
    setEditingNoteId(null);
  };

  const renderOutlineNodes = (nodes: OutlineNode[], depth = 0) => (
    <ul className={depth > 0 ? 'ml-3 border-l border-[var(--lumen-border)] pl-2' : 'space-y-0.5'}>
      {nodes.map((node, i) => {
        const isCurrent = node.page === currentPage;
        return (
          <li key={`${node.title}-${i}`}>
            <button
              type="button"
              disabled={node.page === null}
              onClick={() => node.page && onJumpToPage(node.page)}
              className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs transition-colors ${
                isCurrent
                  ? 'bg-amber-500/15 font-semibold text-amber-400'
                  : 'text-[var(--lumen-text)] hover:bg-[var(--lumen-surface-elevated)]'
              } disabled:opacity-50`}
            >
              <span className="truncate">{node.title}</span>
              {node.page !== null && (
                <span className="shrink-0 font-mono text-[11px] text-[var(--lumen-text-muted)]">
                  {node.page}
                </span>
              )}
            </button>
            {node.items.length > 0 && renderOutlineNodes(node.items, depth + 1)}
          </li>
        );
      })}
    </ul>
  );

  const tabs: { id: SidebarTab; label: string; icon: React.ReactNode; count?: number }[] = [
    { id: 'toc', label: 'Contents', icon: <BookOpen className="h-3.5 w-3.5" /> },
    {
      id: 'highlights',
      label: 'Highlights',
      icon: <Highlighter className="h-3.5 w-3.5" />,
      count: highlights.length,
    },
    {
      id: 'notes',
      label: 'Notes',
      icon: <FileText className="h-3.5 w-3.5" />,
      count: notes.length,
    },
    {
      id: 'bookmarks',
      label: 'Marks',
      icon: <BookmarkIcon className="h-3.5 w-3.5" />,
      count: bookmarks.length,
    },
    { id: 'search', label: 'Search', icon: <Search className="h-3.5 w-3.5" /> },
  ];

  return (
    <aside className="flex h-full w-80 shrink-0 flex-col border-r border-[var(--lumen-border)] bg-[var(--lumen-surface)]">
      {/* Tab Bar */}
      <div className="grid grid-cols-5 border-b border-[var(--lumen-border)] px-1.5 pt-1.5">
        {tabs.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onTabChange(tab.id)}
              title={tab.label}
              className={`relative flex flex-col items-center gap-0.5 rounded-t-lg px-1 py-2 text-[10px] font-medium transition-colors ${
                active
                  ? 'border-b-2 border-[var(--lumen-accent)] text-[var(--lumen-text)]'
                  : 'text-[var(--lumen-text-muted)] hover:text-[var(--lumen-text)]'
              }`}
            >
              <div className="relative">
                {tab.icon}
                {tab.count !== undefined && tab.count > 0 && (
                  <span className="absolute -right-2.5 -top-1.5 flex h-3.5 min-w-3.5 items-center justify-center rounded-full bg-amber-500/20 px-1 text-[9px] font-bold text-amber-400">
                    {tab.count}
                  </span>
                )}
              </div>
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab Body */}
      <div className="flex-1 overflow-y-auto p-3">
        {/* CONTENTS / TOC */}
        {activeTab === 'toc' && (
          <div className="space-y-3">
            {outline.length > 0 ? (
              renderOutlineNodes(outline)
            ) : (
              <div className="rounded-xl border border-dashed border-[var(--lumen-border)] p-4 text-center">
                <p className="text-xs font-medium text-[var(--lumen-text)]">
                  No embedded outline found
                </p>
                <p className="mt-1 text-[11px] text-[var(--lumen-text-muted)]">
                  Jump directly to any of the {pageCount} pages below, or add Bookmarks for your
                  favorite chapters.
                </p>
              </div>
            )}

            <div className="border-t border-[var(--lumen-border)] pt-3">
              <div className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-[var(--lumen-text-muted)]">
                Quick Page Grid
              </div>
              <div className="grid grid-cols-5 gap-1.5">
                {Array.from({ length: Math.min(pageCount, 80) }, (_, i) => i + 1).map((p) => {
                  const hasBm = bookmarks.some((b) => b.page === p);
                  const hasHl = highlights.some((h) => h.page === p);
                  return (
                    <button
                      key={p}
                      type="button"
                      onClick={() => onJumpToPage(p)}
                      className={`relative rounded-md py-1.5 font-mono text-xs transition-colors ${
                        p === currentPage
                          ? 'bg-amber-500 font-bold text-slate-950'
                          : 'bg-[var(--lumen-surface-elevated)] text-[var(--lumen-text-muted)] hover:text-[var(--lumen-text)]'
                      }`}
                    >
                      {p}
                      {(hasBm || hasHl) && (
                        <span className="absolute right-1 top-1 flex gap-0.5">
                          {hasBm && <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />}
                          {hasHl && <span className="h-1.5 w-1.5 rounded-full bg-blue-400" />}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* HIGHLIGHTS */}
        {activeTab === 'highlights' && (
          <div className="space-y-3">
            {/* Category Filter Pills */}
            <div className="flex flex-wrap gap-1">
              <button
                type="button"
                onClick={() => setCategoryFilter('all')}
                className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium transition-colors ${
                  categoryFilter === 'all'
                    ? 'bg-amber-500 text-slate-950'
                    : 'bg-[var(--lumen-surface-elevated)] text-[var(--lumen-text-muted)] hover:text-[var(--lumen-text)]'
                }`}
              >
                All ({highlights.length})
              </button>
              {CATEGORY_LIST.map((cat) => {
                const count = highlights.filter((h) => h.category === cat.id).length;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setCategoryFilter(cat.id)}
                    className={`flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium transition-colors ${
                      categoryFilter === cat.id
                        ? 'bg-[var(--lumen-text)] text-[var(--lumen-bg)]'
                        : 'bg-[var(--lumen-surface-elevated)] text-[var(--lumen-text-muted)] hover:text-[var(--lumen-text)]'
                    }`}
                  >
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: cat.swatch }}
                    />
                    {cat.shortLabel}
                    {count > 0 && <span className="opacity-70">{count}</span>}
                  </button>
                );
              })}
            </div>

            {filteredHighlights.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[var(--lumen-border)] p-5 text-center">
                <Highlighter className="mx-auto mb-2 h-6 w-6 text-[var(--lumen-text-muted)]/60" />
                <p className="text-xs font-medium text-[var(--lumen-text)]">No highlights yet</p>
                <p className="mt-1 text-[11px] leading-relaxed text-[var(--lumen-text-muted)]">
                  Select any text on a PDF page to highlight concepts, theorems, algorithms, or
                  complexity bounds.
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {filteredHighlights.map((hl) => {
                  const cat = HIGHLIGHT_CATEGORIES[hl.category];
                  return (
                    <div
                      key={hl.id}
                      onClick={() => onJumpToPage(hl.page)}
                      className="group cursor-pointer rounded-xl border border-[var(--lumen-border)] bg-[var(--lumen-surface-elevated)] p-3 transition-colors hover:border-[var(--lumen-accent)]/50"
                    >
                      <div className="mb-1.5 flex items-center justify-between gap-2">
                        <span
                          className={`inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[10px] font-semibold ${cat.badgeClass}`}
                        >
                          <span
                            className="h-1.5 w-1.5 rounded-full"
                            style={{ backgroundColor: cat.swatch }}
                          />
                          {cat.shortLabel}
                        </span>
                        <div className="flex items-center gap-1">
                          {hl.flashcard && (
                            <span title="Has Active Recall Flashcard">
                              <Sparkles className="h-3 w-3 text-amber-400" />
                            </span>
                          )}
                          <span className="font-mono text-[10px] text-[var(--lumen-text-muted)]">
                            p. {hl.page}
                          </span>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onEditHighlight(hl);
                            }}
                            title="Edit note or category"
                            className="rounded p-1 text-[var(--lumen-text-muted)] opacity-0 transition-opacity hover:bg-[var(--lumen-surface)] hover:text-[var(--lumen-text)] group-hover:opacity-100"
                          >
                            <Pencil className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onDeleteHighlight(hl.id);
                            }}
                            title="Delete highlight"
                            className="rounded p-1 text-rose-400 opacity-0 transition-opacity hover:bg-rose-500/10 group-hover:opacity-100"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </div>
                      </div>

                      <p
                        style={{ borderLeftColor: cat.swatch }}
                        className="line-clamp-3 border-l-2 pl-2 text-xs leading-relaxed text-[var(--lumen-text)]"
                      >
                        {hl.text}
                      </p>

                      {hl.note && (
                        <div
                          className="lumen-prose mt-2 rounded-lg bg-[var(--lumen-surface)] p-2 text-xs"
                          dangerouslySetInnerHTML={{
                            __html: renderMarkdownWithMath(hl.note),
                          }}
                        />
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* PAGE NOTES */}
        {activeTab === 'notes' && (
          <div className="space-y-3">
            <button
              type="button"
              onClick={startNewNote}
              className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-amber-500 px-3 py-2 text-xs font-semibold text-slate-950 transition-colors hover:bg-amber-400"
            >
              <Plus className="h-3.5 w-3.5" /> New Note on Page {currentPage}
            </button>

            {showNewNoteForm && (
              <form
                onSubmit={handleNoteSubmit}
                className="space-y-2.5 rounded-xl border border-[var(--lumen-accent)]/60 bg-[var(--lumen-surface-elevated)] p-3"
              >
                <input
                  type="text"
                  value={noteTitle}
                  onChange={(e) => setNoteTitle(e.target.value)}
                  placeholder="Note title…"
                  className="w-full rounded-lg border border-[var(--lumen-border)] bg-[var(--lumen-bg)] px-2.5 py-1.5 text-xs font-semibold text-[var(--lumen-text)] focus:border-[var(--lumen-accent)] focus:outline-none"
                />

                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        setNotePreview(false);
                        setNoteContent((c) => `${c}${c ? '\n' : ''}$O(n \\log n)$`);
                      }}
                      className="flex items-center gap-0.5 rounded border border-[var(--lumen-border)] px-1.5 py-0.5 text-[10px] text-[var(--lumen-text-muted)] hover:text-[var(--lumen-text)]"
                    >
                      <Sigma className="h-2.5 w-2.5" /> Math
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setNotePreview(false);
                        setNoteContent((c) => `${c}${c ? '\n' : ''}\`\`\`c\n\n\`\`\``);
                      }}
                      className="flex items-center gap-0.5 rounded border border-[var(--lumen-border)] px-1.5 py-0.5 text-[10px] text-[var(--lumen-text-muted)] hover:text-[var(--lumen-text)]"
                    >
                      <Code2 className="h-2.5 w-2.5" /> Code
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => setNotePreview((v) => !v)}
                    className="flex items-center gap-1 text-[11px] font-medium text-[var(--lumen-accent)]"
                  >
                    {notePreview ? (
                      <>
                        <Pencil className="h-3 w-3" /> Edit
                      </>
                    ) : (
                      <>
                        <Eye className="h-3 w-3" /> Preview
                      </>
                    )}
                  </button>
                </div>

                {notePreview ? (
                  <div
                    className="lumen-prose min-h-[88px] rounded-lg border border-[var(--lumen-border)] bg-[var(--lumen-bg)] p-2.5"
                    dangerouslySetInnerHTML={{
                      __html: renderMarkdownWithMath(noteContent) || '<em>Empty</em>',
                    }}
                  />
                ) : (
                  <textarea
                    value={noteContent}
                    onChange={(e) => setNoteContent(e.target.value)}
                    rows={4}
                    placeholder="Write study notes using Markdown, $LaTeX$, or ```code```…"
                    className="w-full resize-none rounded-lg border border-[var(--lumen-border)] bg-[var(--lumen-bg)] p-2.5 text-xs text-[var(--lumen-text)] focus:border-[var(--lumen-accent)] focus:outline-none"
                  />
                )}

                <input
                  type="text"
                  value={noteTags}
                  onChange={(e) => setNoteTags(e.target.value)}
                  placeholder="Tags (comma-separated: dp, graphs, exam)"
                  className="w-full rounded-lg border border-[var(--lumen-border)] bg-[var(--lumen-bg)] px-2.5 py-1 text-[11px] text-[var(--lumen-text)] focus:border-[var(--lumen-accent)] focus:outline-none"
                />

                <div className="flex justify-end gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setShowNewNoteForm(false);
                      setEditingNoteId(null);
                    }}
                    className="rounded-lg px-2.5 py-1 text-xs text-[var(--lumen-text-muted)] hover:text-[var(--lumen-text)]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="rounded-lg bg-amber-500 px-3 py-1 text-xs font-semibold text-slate-950 hover:bg-amber-400"
                  >
                    Save Note
                  </button>
                </div>
              </form>
            )}

            {notes.length === 0 && !showNewNoteForm ? (
              <div className="rounded-xl border border-dashed border-[var(--lumen-border)] p-5 text-center">
                <FileText className="mx-auto mb-2 h-6 w-6 text-[var(--lumen-text-muted)]/60" />
                <p className="text-xs font-medium text-[var(--lumen-text)]">No study notes yet</p>
                <p className="mt-1 text-[11px] text-[var(--lumen-text-muted)]">
                  Capture proofs, complexity derivations ($O(n \log n)$), and code snippets right
                  next to your textbook.
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {notes.map((note) => (
                  <div
                    key={note.id}
                    onClick={() => onJumpToPage(note.page)}
                    className="group cursor-pointer rounded-xl border border-[var(--lumen-border)] bg-[var(--lumen-surface-elevated)] p-3 transition-colors hover:border-[var(--lumen-accent)]/50"
                  >
                    <div className="mb-1.5 flex items-center justify-between gap-2">
                      <span className="truncate text-xs font-semibold text-[var(--lumen-text)]">
                        {note.title}
                      </span>
                      <div className="flex shrink-0 items-center gap-1">
                        <span className="font-mono text-[10px] text-[var(--lumen-text-muted)]">
                          p. {note.page}
                        </span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            startEditNote(note);
                          }}
                          className="rounded p-1 text-[var(--lumen-text-muted)] opacity-0 hover:text-[var(--lumen-text)] group-hover:opacity-100"
                        >
                          <Pencil className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onDeleteNote(note.id);
                          }}
                          className="rounded p-1 text-rose-400 opacity-0 hover:bg-rose-500/10 group-hover:opacity-100"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    </div>

                    <div
                      className="lumen-prose text-xs"
                      dangerouslySetInnerHTML={{
                        __html: renderMarkdownWithMath(note.content),
                      }}
                    />

                    {note.tags.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-1">
                        {note.tags.map((tag) => (
                          <span
                            key={tag}
                            className="rounded-md bg-[var(--lumen-surface)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--lumen-text-muted)]"
                          >
                            #{tag}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* BOOKMARKS */}
        {activeTab === 'bookmarks' && (
          <div className="space-y-2.5">
            {bookmarks.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[var(--lumen-border)] p-5 text-center">
                <BookmarkIcon className="mx-auto mb-2 h-6 w-6 text-[var(--lumen-text-muted)]/60" />
                <p className="text-xs font-medium text-[var(--lumen-text)]">No bookmarks yet</p>
                <p className="mt-1 text-[11px] text-[var(--lumen-text-muted)]">
                  Click the bookmark icon in the toolbar or press{' '}
                  <kbd className="rounded border border-[var(--lumen-border)] px-1 py-0.5 font-mono text-[10px]">
                    B
                  </kbd>{' '}
                  to mark important chapters or theorems.
                </p>
              </div>
            ) : (
              bookmarks.map((bm) => (
                <div
                  key={bm.id}
                  onClick={() => onJumpToPage(bm.page)}
                  className="group flex cursor-pointer items-center justify-between gap-2 rounded-xl border border-[var(--lumen-border)] bg-[var(--lumen-surface-elevated)] px-3 py-2.5 transition-colors hover:border-[var(--lumen-accent)]/50"
                >
                  <div className="flex min-w-0 flex-1 items-center gap-2">
                    <BookmarkIcon className="h-3.5 w-3.5 shrink-0 fill-amber-400 text-amber-400" />
                    {editingBmId === bm.id ? (
                      <input
                        type="text"
                        autoFocus
                        value={bmLabelDraft}
                        onClick={(e) => e.stopPropagation()}
                        onChange={(e) => setBmLabelDraft(e.target.value)}
                        onBlur={() => {
                          onSaveBookmark({
                            ...bm,
                            label: bmLabelDraft.trim() || `Page ${bm.page}`,
                          });
                          setEditingBmId(null);
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            onSaveBookmark({
                              ...bm,
                              label: bmLabelDraft.trim() || `Page ${bm.page}`,
                            });
                            setEditingBmId(null);
                          }
                        }}
                        className="w-full rounded border border-[var(--lumen-accent)] bg-[var(--lumen-bg)] px-1.5 py-0.5 text-xs text-[var(--lumen-text)] focus:outline-none"
                      />
                    ) : (
                      <span className="truncate text-xs font-medium text-[var(--lumen-text)]">
                        {bm.label}
                      </span>
                    )}
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <span className="font-mono text-[11px] text-[var(--lumen-text-muted)]">
                      p. {bm.page}
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setEditingBmId(bm.id);
                        setBmLabelDraft(bm.label);
                      }}
                      className="rounded p-1 text-[var(--lumen-text-muted)] opacity-0 hover:text-[var(--lumen-text)] group-hover:opacity-100"
                    >
                      <Pencil className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeleteBookmark(bm.id);
                      }}
                      className="rounded p-1 text-rose-400 opacity-0 hover:bg-rose-500/10 group-hover:opacity-100"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* FULL-TEXT SEARCH */}
        {activeTab === 'search' && (
          <div className="space-y-3">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-[var(--lumen-text-muted)]" />
              <input
                ref={searchInputRef}
                type="search"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Search textbook (e.g. Dijkstra, TLB)…"
                className="w-full rounded-xl border border-[var(--lumen-border)] bg-[var(--lumen-bg)] py-2 pl-8 pr-3 text-xs text-[var(--lumen-text)] placeholder:text-[var(--lumen-text-muted)]/60 focus:border-[var(--lumen-accent)] focus:outline-none"
              />
            </div>

            {isSearching && (
              <p className="text-center text-xs text-[var(--lumen-text-muted)]">Searching pages…</p>
            )}

            {!isSearching && searchQuery.trim() && (
              <p className="text-[11px] text-[var(--lumen-text-muted)]">
                {searchMatches.length} {searchMatches.length === 1 ? 'match' : 'matches'} found
              </p>
            )}

            <div className="space-y-2">
              {searchMatches.map((m, idx) => (
                <button
                  key={`${m.page}-${m.matchIndex}-${idx}`}
                  type="button"
                  onClick={() => onJumpToPage(m.page)}
                  className="block w-full rounded-xl border border-[var(--lumen-border)] bg-[var(--lumen-surface-elevated)] p-2.5 text-left transition-colors hover:border-[var(--lumen-accent)]/50"
                >
                  <div className="mb-1 flex items-center justify-between">
                    <span className="font-mono text-[10px] font-semibold text-amber-400">
                      Page {m.page}
                    </span>
                  </div>
                  <p className="text-xs leading-relaxed text-[var(--lumen-text-muted)]">
                    {m.snippet}
                  </p>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </aside>
  );
};
