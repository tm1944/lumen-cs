import React from 'react';
import { Keyboard, X } from 'lucide-react';

interface ShortcutsModalProps {
  onClose: () => void;
}

const SHORTCUTS = [
  { keys: ['←', '→'], desc: 'Previous / Next page' },
  { keys: ['J', 'K'], desc: 'Next / Previous page (Vim style)' },
  { keys: ['+', '-'], desc: 'Zoom in / Zoom out' },
  { keys: ['0'], desc: 'Reset zoom to 115%' },
  { keys: ['D'], desc: 'Cycle reading theme (Light → Sepia → Dark → Midnight)' },
  { keys: ['O'], desc: 'Toggle Peek Original Colors (for diagrams & figures)' },
  { keys: ['B'], desc: 'Toggle bookmark on current page' },
  { keys: ['P'], desc: 'Pin / Unpin current page to split-view reference pane' },
  { keys: ['N'], desc: 'Open Notes tab for current page' },
  { keys: ['/'], desc: 'Full-text search across textbook' },
  { keys: ['S'], desc: 'Toggle study sidebar' },
  { keys: ['?'], desc: 'Show / hide this shortcuts sheet' },
];

export const ShortcutsModal: React.FC<ShortcutsModalProps> = ({ onClose }) => {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-label="Keyboard Shortcuts"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md overflow-hidden rounded-2xl border border-[var(--lumen-border)] bg-[var(--lumen-surface)] shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-[var(--lumen-border)] px-5 py-3.5">
          <div className="flex items-center gap-2">
            <Keyboard className="h-4 w-4 text-amber-400" />
            <span className="text-sm font-semibold text-[var(--lumen-text)]">
              Keyboard Shortcuts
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

        <div className="divide-y divide-[var(--lumen-border)] px-5 py-2">
          {SHORTCUTS.map((s) => (
            <div key={s.desc} className="flex items-center justify-between gap-4 py-2.5 text-xs">
              <span className="text-[var(--lumen-text-muted)]">{s.desc}</span>
              <div className="flex shrink-0 items-center gap-1">
                {s.keys.map((k) => (
                  <kbd
                    key={k}
                    className="rounded-md border border-[var(--lumen-border)] bg-[var(--lumen-surface-elevated)] px-2 py-0.5 font-mono text-[11px] font-semibold text-[var(--lumen-text)]"
                  >
                    {k}
                  </kbd>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
