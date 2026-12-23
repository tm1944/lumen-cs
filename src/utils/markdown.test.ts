import { describe, expect, it } from 'vitest';
import {
  formatDuration,
  generateStudyGuideMarkdown,
  renderMarkdownWithMath,
} from './markdown';
import type { BookMeta, Bookmark, Highlight, PageNote } from '../types/lumen';

describe('renderMarkdownWithMath', () => {
  it('renders inline and block KaTeX math alongside Markdown', () => {
    const html = renderMarkdownWithMath(
      'Merge sort runs in $O(n \\log n)$ time:\n\n$$T(n) = 2T(n/2) + \\Theta(n)$$'
    );
    expect(html).toContain('katex');
    expect(html).toContain('lumen-math-block');
  });

  it('preserves fenced code blocks without evaluating dollar signs inside code', () => {
    const html = renderMarkdownWithMath('```bash\necho $HOME\n```');
    expect(html).toContain('lumen-code-block');
    expect(html).toContain('echo $HOME');
    expect(html).not.toContain('katex');
  });

  it('escapes HTML tags inside inline code', () => {
    const html = renderMarkdownWithMath('Use `<script>` carefully.');
    expect(html).toContain('&lt;script&gt;');
  });
});

describe('formatDuration', () => {
  it('formats seconds, minutes, and hours cleanly', () => {
    expect(formatDuration(45)).toBe('45s');
    expect(formatDuration(180)).toBe('3m');
    expect(formatDuration(3720)).toBe('1h 2m');
  });
});

describe('generateStudyGuideMarkdown', () => {
  it('exports bookmarks, highlights, notes, and flashcards into structured Markdown', () => {
    const book: BookMeta = {
      id: 'b1',
      title: 'CLRS Algorithms',
      fileName: 'clrs.pdf',
      fileSize: 1024,
      pageCount: 10,
      currentPage: 4,
      visitedPages: [1, 2, 3, 4],
      readingSeconds: 1800,
      addedAt: 1,
      lastOpenedAt: 2,
    };
    const highlights: Highlight[] = [
      {
        id: 'h1',
        bookId: 'b1',
        page: 2,
        text: 'A function f(n) is in O(g(n))',
        rects: [{ x: 0.1, y: 0.2, width: 0.5, height: 0.03 }],
        category: 'definition',
        note: 'Upper bound up to constant factor $c$.',
        flashcard: {
          front: 'Define Big-O notation.',
          back: '$0 \\le f(n) \\le c \\cdot g(n)$ for $n \\ge n_0$.',
          confidence: 'good',
          reviewCount: 1,
        },
        createdAt: 1,
        updatedAt: 1,
      },
    ];
    const notes: PageNote[] = [
      {
        id: 'n1',
        bookId: 'b1',
        page: 3,
        title: 'Amortized Push',
        content: 'Doubling capacity gives $O(1)$ amortized append.',
        tags: ['amortized', 'arrays'],
        createdAt: 1,
        updatedAt: 1,
      },
    ];
    const bookmarks: Bookmark[] = [
      { id: 'bm1', bookId: 'b1', page: 2, label: 'Master Theorem', createdAt: 1 },
    ];

    const md = generateStudyGuideMarkdown(book, highlights, notes, bookmarks);
    expect(md).toContain('# CLRS Algorithms — Study Guide');
    expect(md).toContain('4/10 pages (40%)');
    expect(md).toContain('30m');
    expect(md).toContain('## Bookmarks');
    expect(md).toContain('Master Theorem');
    expect(md).toContain('### [Theorem] Page 2');
    expect(md).toContain('## Page Notes');
    expect(md).toContain('#amortized #arrays');
    expect(md).toContain('## Active Recall Flashcards');
    expect(md).toContain('Define Big-O notation.');
  });
});
