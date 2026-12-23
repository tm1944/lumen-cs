import React from 'react';
import { Copy, MessageSquarePlus, Sparkles, X } from 'lucide-react';
import { CATEGORY_LIST, type HighlightCategory } from '../types/lumen';
import type { TextSelectionDraft } from './PdfPageView';

interface SelectionPopoverProps {
  draft: TextSelectionDraft;
  onHighlight: (category: HighlightCategory, openNote?: boolean, openFlashcard?: boolean) => void;
  onCopy: () => void;
  onClose: () => void;
}

export const SelectionPopover: React.FC<SelectionPopoverProps> = ({
  draft,
  onHighlight,
  onCopy,
  onClose,
}) => {
  const clampedX = Math.min(Math.max(draft.anchorX, 170), window.innerWidth - 170);
  const clampedY = Math.max(draft.anchorY - 12, 68);

  return (
    <div
      role="dialog"
      aria-label="Highlight selection toolbar"
      style={{
        left: clampedX,
        top: clampedY,
        transform: 'translate(-50%, -100%)',
      }}
      className="fixed z-50 flex items-center gap-1.5 rounded-xl border border-[var(--lumen-border)] bg-[var(--lumen-surface)] px-2.5 py-1.5 shadow-2xl"
    >
      <div className="flex items-center gap-1 pr-1.5 border-r border-[var(--lumen-border)]">
        {CATEGORY_LIST.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => onHighlight(cat.id)}
            title={`${cat.label} (${cat.shortcut}) — ${cat.description}`}
            className="group relative flex h-6 w-6 items-center justify-center rounded-full transition-transform hover:scale-115 focus:outline-none"
          >
            <span
              className="h-4 w-4 rounded-full ring-2 ring-transparent transition-all group-hover:ring-white/60"
              style={{ backgroundColor: cat.swatch }}
            />
          </button>
        ))}
      </div>

      <button
        type="button"
        onClick={() => onHighlight('concept', true, false)}
        title="Highlight & attach Markdown/LaTeX note"
        className="flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-[var(--lumen-text)] hover:bg-[var(--lumen-surface-elevated)]"
      >
        <MessageSquarePlus className="h-3.5 w-3.5 text-amber-400" />
        <span>Note</span>
      </button>

      <button
        type="button"
        onClick={() => onHighlight('definition', false, true)}
        title="Highlight & create Active Recall Flashcard"
        className="flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-[var(--lumen-text)] hover:bg-[var(--lumen-surface-elevated)]"
      >
        <Sparkles className="h-3.5 w-3.5 text-blue-400" />
        <span>Card</span>
      </button>

      <button
        type="button"
        onClick={onCopy}
        title="Copy selected text"
        className="rounded-lg p-1.5 text-[var(--lumen-text-muted)] hover:bg-[var(--lumen-surface-elevated)] hover:text-[var(--lumen-text)]"
      >
        <Copy className="h-3.5 w-3.5" />
      </button>

      <button
        type="button"
        onClick={onClose}
        title="Dismiss"
        className="rounded-lg p-1 text-[var(--lumen-text-muted)] hover:bg-[var(--lumen-surface-elevated)] hover:text-[var(--lumen-text)]"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );
};
