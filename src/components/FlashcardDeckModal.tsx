import React, { useMemo, useState } from 'react';
import { ArrowRight, CheckCircle2, RotateCcw, Sparkles, X } from 'lucide-react';
import {
  HIGHLIGHT_CATEGORIES,
  type FlashcardConfidence,
  type Highlight,
} from '../types/lumen';
import { renderMarkdownWithMath } from '../utils/markdown';

interface FlashcardDeckModalProps {
  highlights: Highlight[];
  onRateCard: (highlight: Highlight, confidence: FlashcardConfidence) => void;
  onJumpToPage: (page: number) => void;
  onClose: () => void;
}

export const FlashcardDeckModal: React.FC<FlashcardDeckModalProps> = ({
  highlights,
  onRateCard,
  onJumpToPage,
  onClose,
}) => {
  const cards = useMemo(
    () => highlights.filter((h) => Boolean(h.flashcard)),
    [highlights]
  );

  const [index, setIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [sessionDone, setSessionDone] = useState(false);

  const current = cards[index];
  const masteredCount = cards.filter(
    (c) => c.flashcard?.confidence === 'good' || c.flashcard?.confidence === 'easy'
  ).length;

  const handleRate = (confidence: FlashcardConfidence) => {
    if (!current) return;
    onRateCard(current, confidence);
    setRevealed(false);
    if (index + 1 < cards.length) {
      setIndex(index + 1);
    } else {
      setSessionDone(true);
    }
  };

  const restart = () => {
    setIndex(0);
    setRevealed(false);
    setSessionDone(false);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-label="Active Recall Flashcards"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-xl overflow-hidden rounded-2xl border border-[var(--lumen-border)] bg-[var(--lumen-surface)] shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[var(--lumen-border)] px-5 py-3.5">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-amber-400" />
            <span className="text-sm font-semibold text-[var(--lumen-text)]">
              Active Recall Deck
            </span>
            {cards.length > 0 && (
              <span className="rounded-md bg-[var(--lumen-surface-elevated)] px-2 py-0.5 font-mono text-xs text-[var(--lumen-text-muted)]">
                {masteredCount}/{cards.length} mastered
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-[var(--lumen-text-muted)] hover:bg-[var(--lumen-surface-elevated)] hover:text-[var(--lumen-text)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6">
          {cards.length === 0 ? (
            <div className="py-8 text-center">
              <Sparkles className="mx-auto mb-3 h-9 w-9 text-amber-400/60" />
              <h3 className="text-sm font-semibold text-[var(--lumen-text)]">
                No flashcards in this textbook yet
              </h3>
              <p className="mx-auto mt-1.5 max-w-sm text-xs leading-relaxed text-[var(--lumen-text-muted)]">
                Select any definition, theorem, or algorithm in the PDF and click{' '}
                <strong className="text-[var(--lumen-text)]">Card</strong> to turn it into an
                active-recall flashcard.
              </p>
            </div>
          ) : sessionDone ? (
            <div className="py-8 text-center">
              <CheckCircle2 className="mx-auto mb-3 h-10 w-10 text-emerald-400" />
              <h3 className="text-base font-semibold text-[var(--lumen-text)]">
                Review Session Complete!
              </h3>
              <p className="mt-1 text-xs text-[var(--lumen-text-muted)]">
                You reviewed {cards.length} {cards.length === 1 ? 'card' : 'cards'} ({masteredCount}{' '}
                mastered).
              </p>
              <div className="mt-5 flex justify-center gap-2">
                <button
                  type="button"
                  onClick={restart}
                  className="flex items-center gap-1.5 rounded-xl border border-[var(--lumen-border)] px-4 py-2 text-xs font-medium text-[var(--lumen-text)] hover:bg-[var(--lumen-surface-elevated)]"
                >
                  <RotateCcw className="h-3.5 w-3.5" /> Study Again
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-xl bg-amber-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-amber-400"
                >
                  Back to Reading
                </button>
              </div>
            </div>
          ) : (
            current?.flashcard && (
              <div className="space-y-4">
                {/* Progress bar */}
                <div className="flex items-center justify-between text-[11px] text-[var(--lumen-text-muted)]">
                  <span>
                    Card {index + 1} of {cards.length}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      onJumpToPage(current.page);
                      onClose();
                    }}
                    className="flex items-center gap-1 text-amber-400 hover:underline"
                  >
                    Source: Page {current.page} <ArrowRight className="h-3 w-3" />
                  </button>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--lumen-surface-elevated)]">
                  <div
                    className="h-full bg-amber-500 transition-all duration-300"
                    style={{ width: `${((index + 1) / cards.length) * 100}%` }}
                  />
                </div>

                {/* Card Surface */}
                <div className="min-h-[220px] rounded-2xl border border-[var(--lumen-border)] bg-[var(--lumen-surface-elevated)] p-6">
                  <div className="mb-3 flex items-center justify-between">
                    <span
                      className={`rounded-md border px-2 py-0.5 text-[10px] font-semibold ${
                        HIGHLIGHT_CATEGORIES[current.category].badgeClass
                      }`}
                    >
                      {HIGHLIGHT_CATEGORIES[current.category].label}
                    </span>
                    <span className="text-[10px] uppercase tracking-wider text-[var(--lumen-text-muted)]">
                      {revealed ? 'Answer' : 'Question'}
                    </span>
                  </div>

                  <p className="text-base font-medium leading-relaxed text-[var(--lumen-text)]">
                    {current.flashcard.front}
                  </p>

                  {revealed && (
                    <div className="mt-4 border-t border-[var(--lumen-border)] pt-4">
                      <div
                        className="lumen-prose text-sm"
                        dangerouslySetInnerHTML={{
                          __html: renderMarkdownWithMath(current.flashcard.back),
                        }}
                      />
                    </div>
                  )}
                </div>

                {/* Action Controls */}
                {!revealed ? (
                  <button
                    type="button"
                    onClick={() => setRevealed(true)}
                    className="w-full rounded-xl bg-amber-500 py-2.5 text-xs font-semibold text-slate-950 transition-colors hover:bg-amber-400"
                  >
                    Reveal Answer
                  </button>
                ) : (
                  <div className="grid grid-cols-4 gap-2">
                    <button
                      type="button"
                      onClick={() => handleRate('again')}
                      className="rounded-xl border border-rose-500/30 bg-rose-500/10 py-2 text-xs font-semibold text-rose-400 hover:bg-rose-500/20"
                    >
                      Again
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRate('hard')}
                      className="rounded-xl border border-amber-500/30 bg-amber-500/10 py-2 text-xs font-semibold text-amber-400 hover:bg-amber-500/20"
                    >
                      Hard
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRate('good')}
                      className="rounded-xl border border-blue-500/30 bg-blue-500/10 py-2 text-xs font-semibold text-blue-400 hover:bg-blue-500/20"
                    >
                      Good
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRate('easy')}
                      className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 py-2 text-xs font-semibold text-emerald-400 hover:bg-emerald-500/20"
                    >
                      Easy
                    </button>
                  </div>
                )}
              </div>
            )
          )}
        </div>
      </div>
    </div>
  );
};
