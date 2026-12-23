import katex from 'katex';
import { marked } from 'marked';
import {
  HIGHLIGHT_CATEGORIES,
  type BookMeta,
  type Bookmark,
  type Highlight,
  type PageNote,
} from '../types/lumen';

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

/**
 * Renders Markdown with inline ($...$) and block ($$...$$) KaTeX math support.
 * Protects fenced code blocks and inline code from math substitution.
 */
export function renderMarkdownWithMath(input: string): string {
  if (!input.trim()) return '';

  const placeholders: string[] = [];
  const hold = (html: string) => {
    const idx = placeholders.length;
    placeholders.push(html);
    return `@@LUMEN_TOKEN_${idx}@@`;
  };

  // 1. Protect fenced code blocks
  let processed = input.replace(/```([\w-]*)\n([\s\S]*?)```/g, (_m, lang, code) => {
    const langLabel = lang ? `<div class="lumen-code-lang">${escapeHtml(lang)}</div>` : '';
    return hold(
      `<pre class="lumen-code-block">${langLabel}<code>${escapeHtml(code.replace(/\n$/, ''))}</code></pre>`
    );
  });

  // 2. Protect inline code
  processed = processed.replace(/`([^`\n]+)`/g, (_m, code) =>
    hold(`<code class="lumen-inline-code">${escapeHtml(code)}</code>`)
  );

  // 3. Display math $$...$$
  processed = processed.replace(/\$\$([\s\S]+?)\$\$/g, (_m, expr) => {
    try {
      return hold(
        `<div class="lumen-math-block">${katex.renderToString(expr.trim(), {
          displayMode: true,
          throwOnError: false,
        })}</div>`
      );
    } catch {
      return hold(`<code>${escapeHtml(expr)}</code>`);
    }
  });

  // 4. Inline math $...$
  processed = processed.replace(/(?<!\\)\$([^\n$]+?)(?<!\\)\$/g, (_m, expr) => {
    try {
      return hold(
        katex.renderToString(expr.trim(), {
          displayMode: false,
          throwOnError: false,
        })
      );
    } catch {
      return hold(`<code>${escapeHtml(expr)}</code>`);
    }
  });

  let html = marked.parse(processed, { async: false, breaks: true, gfm: true }) as string;

  // Restore placeholders
  html = html.replace(/@@LUMEN_TOKEN_(\d+)@@/g, (_m, idx) => placeholders[Number(idx)] ?? '');

  return html;
}

export function formatDuration(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  if (hours > 0) return `${hours}h ${mins}m`;
  if (mins > 0) return `${mins}m`;
  return `${s}s`;
}

export function generateStudyGuideMarkdown(
  book: BookMeta,
  highlights: Highlight[],
  notes: PageNote[],
  bookmarks: Bookmark[]
): string {
  const lines: string[] = [];
  const pct = book.pageCount > 0 ? Math.round((book.visitedPages.length / book.pageCount) * 100) : 0;

  lines.push(`# ${book.title} — Study Guide`);
  lines.push('');
  lines.push(`- **Exported from**: Lumen CS PDF Reader`);
  lines.push(`- **Progress**: ${book.visitedPages.length}/${book.pageCount} pages (${pct}%)`);
  lines.push(`- **Study Time**: ${formatDuration(book.readingSeconds)}`);
  lines.push(`- **Highlights**: ${highlights.length} | **Notes**: ${notes.length} | **Bookmarks**: ${bookmarks.length}`);
  lines.push('');

  if (bookmarks.length > 0) {
    lines.push('## Bookmarks');
    lines.push('');
    for (const bm of bookmarks) {
      lines.push(`- **p. ${bm.page}** — ${bm.label}`);
    }
    lines.push('');
  }

  if (highlights.length > 0) {
    lines.push('## Highlights & Annotations');
    lines.push('');
    for (const hl of highlights) {
      const cat = HIGHLIGHT_CATEGORIES[hl.category];
      lines.push(`### [${cat.shortLabel}] Page ${hl.page}`);
      lines.push('');
      lines.push(`> ${hl.text.replace(/\n/g, '\n> ')}`);
      lines.push('');
      if (hl.note?.trim()) {
        lines.push(`**Note:** ${hl.note.trim()}`);
        lines.push('');
      }
      if (hl.flashcard) {
        lines.push(`- **Q:** ${hl.flashcard.front}`);
        lines.push(`- **A:** ${hl.flashcard.back}`);
        lines.push('');
      }
    }
  }

  if (notes.length > 0) {
    lines.push('## Page Notes');
    lines.push('');
    for (const note of notes) {
      const tags = note.tags.length > 0 ? ` _(${note.tags.map((t) => `#${t}`).join(' ')})_` : '';
      lines.push(`### p. ${note.page} — ${note.title}${tags}`);
      lines.push('');
      lines.push(note.content.trim());
      lines.push('');
    }
  }

  const flashcards = highlights.filter((h) => Boolean(h.flashcard));
  if (flashcards.length > 0) {
    lines.push('## Active Recall Flashcards');
    lines.push('');
    flashcards.forEach((h, i) => {
      if (!h.flashcard) return;
      lines.push(`${i + 1}. **Q (p. ${h.page}):** ${h.flashcard.front}`);
      lines.push(`   **A:** ${h.flashcard.back}`);
      lines.push('');
    });
  }

  return lines.join('\n');
}
