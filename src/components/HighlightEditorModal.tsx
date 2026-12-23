import React, { useMemo, useState } from 'react';
import { Code2, Eye, Pencil, Sigma, Sparkles, Trash2, X } from 'lucide-react';
import {
  CATEGORY_LIST,
  type Highlight,
  type HighlightCategory,
} from '../types/lumen';
import { renderMarkdownWithMath } from '../utils/markdown';

interface HighlightEditorModalProps {
  highlight: Highlight;
  initialTab?: 'note' | 'flashcard';
  onSave: (updated: Highlight) => void;
  onDelete: (id: string) => void;
  onClose: () => void;
}

export const HighlightEditorModal: React.FC<HighlightEditorModalProps> = ({
  highlight,
  initialTab = 'note',
  onSave,
  onDelete,
  onClose,
}) => {
  const [category, setCategory] = useState<HighlightCategory>(highlight.category);
  const [note, setNote] = useState(highlight.note ?? '');
  const [previewMode, setPreviewMode] = useState(false);
  const [tab, setTab] = useState<'note' | 'flashcard'>(initialTab);

  const [hasFlashcard, setHasFlashcard] = useState(
    Boolean(highlight.flashcard) || initialTab === 'flashcard'
  );
  const [front, setFront] = useState(
    highlight.flashcard?.front ??
      `Explain this concept (p. ${highlight.page}):`
  );
  const [back, setBack] = useState(highlight.flashcard?.back ?? highlight.text);

  const renderedPreview = useMemo(() => renderMarkdownWithMath(note), [note]);

  const insertSnippet = (snippet: string) => {
    setPreviewMode(false);
    setNote((prev) => (prev ? `${prev}\n${snippet}` : snippet));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const updated: Highlight = {
      ...highlight,
      category,
      note: note.trim() ? note : undefined,
      flashcard:
        hasFlashcard && front.trim() && back.trim()
          ? {
              front: front.trim(),
              back: back.trim(),
              confidence: highlight.flashcard?.confidence ?? 'new',
              reviewCount: highlight.flashcard?.reviewCount ?? 0,
              lastReviewedAt: highlight.flashcard?.lastReviewedAt,
            }
          : undefined,
      updatedAt: Date.now(),
    };
    onSave(updated);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-label="Edit highlight and study note"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-xl overflow-hidden rounded-2xl border border-[var(--lumen-border)] bg-[var(--lumen-surface)] shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[var(--lumen-border)] px-5 py-3.5">
          <div className="flex items-center gap-2">
            <span className="text-sm font-semibold text-[var(--lumen-text)]">
              Highlight Annotation
            </span>
            <span className="rounded-md bg-[var(--lumen-surface-elevated)] px-2 py-0.5 text-xs font-medium text-[var(--lumen-text-muted)]">
              Page {highlight.page}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-[var(--lumen-text-muted)] hover:bg-[var(--lumen-surface-elevated)] hover:text-[var(--lumen-text)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-5">
          {/* Excerpt */}
          <blockquote
            style={{ borderLeftColor: CATEGORY_LIST.find((c) => c.id === category)?.swatch }}
            className="max-h-24 overflow-y-auto rounded-r-lg border-l-3 bg-[var(--lumen-surface-elevated)] px-3.5 py-2.5 text-xs leading-relaxed text-[var(--lumen-text-muted)]"
          >
            “{highlight.text}”
          </blockquote>

          {/* Semantic CS Category Selector */}
          <div>
            <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-[var(--lumen-text-muted)]">
              CS Category
            </label>
            <div className="flex flex-wrap gap-1.5">
              {CATEGORY_LIST.map((cat) => {
                const selected = cat.id === category;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setCategory(cat.id)}
                    className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors ${
                      selected
                        ? 'border-[var(--lumen-accent)] bg-[var(--lumen-surface-elevated)] text-[var(--lumen-text)]'
                        : 'border-[var(--lumen-border)] text-[var(--lumen-text-muted)] hover:text-[var(--lumen-text)]'
                    }`}
                  >
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: cat.swatch }}
                    />
                    {cat.shortLabel}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Note vs Flashcard tabs */}
          <div className="flex items-center gap-2 border-b border-[var(--lumen-border)]">
            <button
              type="button"
              onClick={() => setTab('note')}
              className={`border-b-2 px-3 py-2 text-xs font-semibold transition-colors ${
                tab === 'note'
                  ? 'border-[var(--lumen-accent)] text-[var(--lumen-text)]'
                  : 'border-transparent text-[var(--lumen-text-muted)] hover:text-[var(--lumen-text)]'
              }`}
            >
              Study Note (Markdown + LaTeX)
            </button>
            <button
              type="button"
              onClick={() => {
                setTab('flashcard');
                setHasFlashcard(true);
              }}
              className={`flex items-center gap-1.5 border-b-2 px-3 py-2 text-xs font-semibold transition-colors ${
                tab === 'flashcard'
                  ? 'border-[var(--lumen-accent)] text-[var(--lumen-text)]'
                  : 'border-transparent text-[var(--lumen-text-muted)] hover:text-[var(--lumen-text)]'
              }`}
            >
              <Sparkles className="h-3.5 w-3.5 text-amber-400" />
              Active Recall Card
            </button>
          </div>

          {tab === 'note' ? (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => insertSnippet('$O(n \\log n)$')}
                    className="flex items-center gap-1 rounded-md border border-[var(--lumen-border)] px-2 py-0.5 text-[11px] text-[var(--lumen-text-muted)] hover:bg-[var(--lumen-surface-elevated)] hover:text-[var(--lumen-text)]"
                  >
                    <Sigma className="h-3 w-3" /> Big-O
                  </button>
                  <button
                    type="button"
                    onClick={() => insertSnippet('$$T(n) = 2T(n/2) + \\Theta(n)$$')}
                    className="rounded-md border border-[var(--lumen-border)] px-2 py-0.5 text-[11px] text-[var(--lumen-text-muted)] hover:bg-[var(--lumen-surface-elevated)] hover:text-[var(--lumen-text)]"
                  >
                    Block Math
                  </button>
                  <button
                    type="button"
                    onClick={() => insertSnippet('```python\n# implementation\n```')}
                    className="flex items-center gap-1 rounded-md border border-[var(--lumen-border)] px-2 py-0.5 text-[11px] text-[var(--lumen-text-muted)] hover:bg-[var(--lumen-surface-elevated)] hover:text-[var(--lumen-text)]"
                  >
                    <Code2 className="h-3 w-3" /> Code
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => setPreviewMode((v) => !v)}
                  className="flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-medium text-[var(--lumen-accent)] hover:bg-[var(--lumen-surface-elevated)]"
                >
                  {previewMode ? (
                    <>
                      <Pencil className="h-3 w-3" /> Write
                    </>
                  ) : (
                    <>
                      <Eye className="h-3 w-3" /> Preview
                    </>
                  )}
                </button>
              </div>

              {previewMode ? (
                <div
                  className="lumen-prose min-h-[120px] rounded-xl border border-[var(--lumen-border)] bg-[var(--lumen-surface-elevated)] p-3"
                  dangerouslySetInnerHTML={{
                    __html:
                      renderedPreview ||
                      '<span style="opacity:0.5">Nothing to preview yet.</span>',
                  }}
                />
              ) : (
                <textarea
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  rows={5}
                  placeholder="Write your mental model, intuition, proof sketch, or complexity analysis… Supports Markdown, ```code```, and $LaTeX$."
                  className="w-full resize-none rounded-xl border border-[var(--lumen-border)] bg-[var(--lumen-bg)] p-3 text-sm text-[var(--lumen-text)] placeholder:text-[var(--lumen-text-muted)]/60 focus:border-[var(--lumen-accent)] focus:outline-none"
                />
              )}
            </div>
          ) : (
            <div className="space-y-3">
              <label className="flex items-center gap-2 text-xs text-[var(--lumen-text-muted)]">
                <input
                  type="checkbox"
                  checked={hasFlashcard}
                  onChange={(e) => setHasFlashcard(e.target.checked)}
                  className="accent-amber-500"
                />
                Include this highlight in the Active Recall Flashcard deck
              </label>
              {hasFlashcard && (
                <>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-[var(--lumen-text-muted)]">
                      Front (Question / Prompt)
                    </label>
                    <input
                      type="text"
                      value={front}
                      onChange={(e) => setFront(e.target.value)}
                      placeholder="e.g. What are the 3 cases of the Master Theorem?"
                      className="w-full rounded-xl border border-[var(--lumen-border)] bg-[var(--lumen-bg)] px-3 py-2 text-sm text-[var(--lumen-text)] focus:border-[var(--lumen-accent)] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-[var(--lumen-text-muted)]">
                      Back (Answer — supports Markdown & $LaTeX$)
                    </label>
                    <textarea
                      value={back}
                      onChange={(e) => setBack(e.target.value)}
                      rows={4}
                      className="w-full resize-none rounded-xl border border-[var(--lumen-border)] bg-[var(--lumen-bg)] p-3 text-sm text-[var(--lumen-text)] focus:border-[var(--lumen-accent)] focus:outline-none"
                    />
                  </div>
                </>
              )}
            </div>
          )}

          {/* Footer */}
          <div className="flex items-center justify-between pt-2">
            <button
              type="button"
              onClick={() => onDelete(highlight.id)}
              className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium text-rose-400 hover:bg-rose-500/10"
            >
              <Trash2 className="h-3.5 w-3.5" /> Delete
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg border border-[var(--lumen-border)] px-3.5 py-1.5 text-xs font-medium text-[var(--lumen-text-muted)] hover:bg-[var(--lumen-surface-elevated)] hover:text-[var(--lumen-text)]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg bg-amber-500 px-4 py-1.5 text-xs font-semibold text-slate-950 shadow-sm hover:bg-amber-400"
              >
                Save Changes
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
