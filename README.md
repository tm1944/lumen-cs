# Lumen — CS Textbook PDF Reader

**Lumen** is a local-first, distraction-free PDF reader designed specifically for reading Computer Science textbooks (CLRS, OSTEP, SICP, CS:APP, DDIA) while learning fundamentals.

## Features

- **4 Smart Reading Themes**: Light, Warm Sepia, Dark (`invert + hue-rotate` so diagrams keep natural colors while text is easy on the eyes), and Midnight OLED — plus a **Peek Original Colors (`O`)** toggle to inspect figures and diagrams in their true colors.
- **5 Semantic CS Highlight Categories**: Select any text on a PDF page to highlight it as:
  - 🟡 **Core Concept**
  - 🔵 **Definition / Theorem**
  - 🟢 **Algorithm / Code**
  - 🟣 **Formula / Complexity**
  - 🔴 **Question / Revisit**
- **Rich Markdown + KaTeX Study Notes**: Attach notes directly to highlights or add standalone page notes with live Markdown, fenced code blocks, and inline/block LaTeX math (`$O(n \log n)$`, `$$T(n) = 2T(n/2) + \Theta(n)$$`).
- **Bookmarks & Embedded Table of Contents**: Auto-extracted PDF outline, quick page grid with bookmark/highlight dots, and one-click editable bookmarks (`B`).
- **Split-View Pinned Reference Page (`P`)**: Keep a theorem, recurrence, figure, or algorithm pinned side-by-side while reading ahead in the textbook.
- **Active Recall Flashcards**: Turn any highlight into a Q&A flashcard linked to its source page, and drill them with confidence tracking (*Again / Hard / Good / Easy*).
- **Full-Text Search (`/`)**: Instant search across all pages with contextual snippets and one-click jump.
- **Pomodoro Study Timer & Progress Tracking**: Built-in 25/5 focus timer, pages explored %, and total reading time per textbook.
- **Export Study Guide**: Export all highlights, notes, bookmarks, and flashcards to clean **Markdown** (Obsidian/Notion/GitHub ready) or **JSON** backup.
- **100% Local Persistence**: Textbooks, covers, highlights, notes, and bookmarks are stored locally in IndexedDB — no cloud account required.
- **Bundled Sample CS Textbook**: Includes an 8-chapter *Fundamentals of Computer Science* PDF so you can test every feature immediately.

## Getting Started

```bash
npm install
npm run dev
```

Open `http://localhost:5173` in your browser, click **Open Sample CS Textbook**, or drag and drop any local PDF onto the shelf.

## Scripts

- `npm run dev` — Start Vite development server
- `npm run build` — Type-check with TypeScript and build production bundle
- `npm test` — Run unit tests with Vitest
- `npm run generate:sample` — Regenerate the bundled CS Fundamentals sample PDF

## Keyboard Shortcuts

| Key | Action |
| --- | --- |
| `←` / `→` or `K` / `J` | Previous / Next page |
| `+` / `-` / `0` | Zoom in / out / reset |
| `D` | Cycle reading theme |
| `O` | Peek original colors (diagrams) |
| `B` | Toggle bookmark on current page |
| `P` | Pin / unpin reference page |
| `N` | Open Notes tab |
| `/` | Full-text search |
| `S` | Toggle sidebar |
| `?` | Show shortcuts cheat sheet |
