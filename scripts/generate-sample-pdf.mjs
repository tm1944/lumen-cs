import { PDFDocument, StandardFonts, rgb, PDFName, PDFString, PDFArray, PDFNumber } from 'pdf-lib';
import fs from 'node:fs';
import path from 'node:path';

const OUTPUT_PATH = path.resolve('public/sample-cs-fundamentals.pdf');

const PAGE_W = 612; // Letter width
const PAGE_H = 792; // Letter height
const MARGIN_X = 56;
const CONTENT_W = PAGE_W - MARGIN_X * 2;

function wrapText(text, font, size, maxWidth) {
  const words = text.split(/\s+/);
  const lines = [];
  let current = '';
  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (font.widthOfTextAtSize(test, size) <= maxWidth) {
      current = test;
    } else {
      if (current) lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

class PageBuilder {
  constructor(pdfDoc, fonts, pageNum, headerTitle) {
    this.page = pdfDoc.addPage([PAGE_W, PAGE_H]);
    this.fonts = fonts;
    this.y = PAGE_H - 64;
    this.pageNum = pageNum;
    this.headerTitle = headerTitle;

    // White paper background
    this.page.drawRectangle({
      x: 0,
      y: 0,
      width: PAGE_W,
      height: PAGE_H,
      color: rgb(1, 1, 1),
    });

    if (pageNum > 1) {
      this.page.drawText(headerTitle, {
        x: MARGIN_X,
        y: PAGE_H - 36,
        size: 8.5,
        font: fonts.italic,
        color: rgb(0.42, 0.45, 0.5),
      });
      this.page.drawText(`${pageNum}`, {
        x: PAGE_W - MARGIN_X - 10,
        y: PAGE_H - 36,
        size: 8.5,
        font: fonts.bold,
        color: rgb(0.42, 0.45, 0.5),
      });
      this.page.drawLine({
        start: { x: MARGIN_X, y: PAGE_H - 44 },
        end: { x: PAGE_W - MARGIN_X, y: PAGE_H - 44 },
        thickness: 0.5,
        color: rgb(0.84, 0.86, 0.9),
      });
    }
  }

  chapterHeader(num, title) {
    this.page.drawText(`CHAPTER ${num}`, {
      x: MARGIN_X,
      y: this.y,
      size: 10,
      font: this.fonts.bold,
      color: rgb(0.15, 0.35, 0.72),
    });
    this.y -= 24;
    this.page.drawText(title, {
      x: MARGIN_X,
      y: this.y,
      size: 20,
      font: this.fonts.bold,
      color: rgb(0.08, 0.1, 0.14),
    });
    this.y -= 12;
    this.page.drawLine({
      start: { x: MARGIN_X, y: this.y },
      end: { x: MARGIN_X + 120, y: this.y },
      thickness: 2,
      color: rgb(0.15, 0.35, 0.72),
    });
    this.y -= 24;
  }

  section(title) {
    this.y -= 6;
    this.page.drawText(title, {
      x: MARGIN_X,
      y: this.y,
      size: 13,
      font: this.fonts.bold,
      color: rgb(0.12, 0.15, 0.22),
    });
    this.y -= 18;
  }

  paragraph(text) {
    const lines = wrapText(text, this.fonts.regular, 10.5, CONTENT_W);
    for (const line of lines) {
      this.page.drawText(line, {
        x: MARGIN_X,
        y: this.y,
        size: 10.5,
        font: this.fonts.regular,
        color: rgb(0.16, 0.18, 0.22),
      });
      this.y -= 15.5;
    }
    this.y -= 6;
  }

  callout(label, text, accentRgb = rgb(0.15, 0.35, 0.72), bgRgb = rgb(0.94, 0.96, 1)) {
    const lines = wrapText(text, this.fonts.regular, 10, CONTENT_W - 28);
    const boxH = 26 + lines.length * 14.5 + 10;
    const boxY = this.y - boxH + 12;

    this.page.drawRectangle({
      x: MARGIN_X,
      y: boxY,
      width: CONTENT_W,
      height: boxH,
      color: bgRgb,
    });
    this.page.drawRectangle({
      x: MARGIN_X,
      y: boxY,
      width: 3.5,
      height: boxH,
      color: accentRgb,
    });

    this.page.drawText(label, {
      x: MARGIN_X + 14,
      y: this.y - 4,
      size: 9.5,
      font: this.fonts.bold,
      color: accentRgb,
    });

    let lineY = this.y - 20;
    for (const line of lines) {
      this.page.drawText(line, {
        x: MARGIN_X + 14,
        y: lineY,
        size: 10,
        font: this.fonts.regular,
        color: rgb(0.15, 0.17, 0.22),
      });
      lineY -= 14.5;
    }
    this.y = boxY - 14;
  }

  codeBlock(title, codeLines) {
    const boxH = 22 + codeLines.length * 13.5 + 10;
    const boxY = this.y - boxH + 12;

    this.page.drawRectangle({
      x: MARGIN_X,
      y: boxY,
      width: CONTENT_W,
      height: boxH,
      color: rgb(0.95, 0.96, 0.97),
      borderColor: rgb(0.82, 0.85, 0.9),
      borderWidth: 0.75,
    });

    this.page.drawText(title, {
      x: MARGIN_X + 12,
      y: this.y - 3,
      size: 8.5,
      font: this.fonts.bold,
      color: rgb(0.32, 0.36, 0.44),
    });

    let lineY = this.y - 19;
    for (const line of codeLines) {
      this.page.drawText(line, {
        x: MARGIN_X + 12,
        y: lineY,
        size: 9,
        font: this.fonts.mono,
        color: rgb(0.1, 0.14, 0.22),
      });
      lineY -= 13.5;
    }
    this.y = boxY - 14;
  }

  table(headers, rows, colWidths) {
    const rowH = 20;
    const totalH = rowH * (rows.length + 1);
    const startY = this.y + 8;

    // Header row
    this.page.drawRectangle({
      x: MARGIN_X,
      y: startY - rowH,
      width: CONTENT_W,
      height: rowH,
      color: rgb(0.92, 0.94, 0.98),
    });

    let x = MARGIN_X + 8;
    headers.forEach((h, i) => {
      this.page.drawText(h, {
        x,
        y: startY - 14,
        size: 9,
        font: this.fonts.bold,
        color: rgb(0.12, 0.16, 0.26),
      });
      x += colWidths[i];
    });

    rows.forEach((row, rIdx) => {
      const ry = startY - rowH * (rIdx + 2);
      if (rIdx % 2 === 1) {
        this.page.drawRectangle({
          x: MARGIN_X,
          y: ry,
          width: CONTENT_W,
          height: rowH,
          color: rgb(0.98, 0.985, 0.995),
        });
      }
      let cx = MARGIN_X + 8;
      row.forEach((cell, i) => {
        this.page.drawText(cell, {
          x: cx,
          y: ry + 6,
          size: 9,
          font: i === 0 ? this.fonts.bold : this.fonts.regular,
          color: rgb(0.18, 0.2, 0.24),
        });
        cx += colWidths[i];
      });
    });

    this.page.drawRectangle({
      x: MARGIN_X,
      y: startY - totalH,
      width: CONTENT_W,
      height: totalH,
      borderColor: rgb(0.82, 0.85, 0.9),
      borderWidth: 0.6,
    });

    this.y = startY - totalH - 18;
  }
}

function addOutline(pdfDoc, entries) {
  const ctx = pdfDoc.context;
  const pages = pdfDoc.getPages();
  const outlineRef = ctx.nextRef();
  const itemRefs = entries.map(() => ctx.nextRef());

  entries.forEach((entry, idx) => {
    const pageRef = pages[entry.pageIndex].ref;
    const dest = PDFArray.withContext(ctx);
    dest.push(pageRef);
    dest.push(PDFName.of('Fit'));

    const dict = ctx.obj({
      Title: PDFString.of(entry.title),
      Parent: outlineRef,
      Dest: dest,
    });

    if (idx > 0) dict.set(PDFName.of('Prev'), itemRefs[idx - 1]);
    if (idx < entries.length - 1) dict.set(PDFName.of('Next'), itemRefs[idx + 1]);

    ctx.assign(itemRefs[idx], dict);
  });

  const outlineDict = ctx.obj({
    Type: PDFName.of('Outlines'),
    First: itemRefs[0],
    Last: itemRefs[itemRefs.length - 1],
    Count: PDFNumber.of(entries.length),
  });
  ctx.assign(outlineRef, outlineDict);
  pdfDoc.catalog.set(PDFName.of('Outlines'), outlineRef);
}

async function main() {
  const pdfDoc = await PDFDocument.create();
  pdfDoc.setTitle('Fundamentals of Computer Science');
  pdfDoc.setAuthor('Lumen Study Edition');
  pdfDoc.setSubject('Algorithms, Data Structures, and Computer Systems');

  const fonts = {
    regular: await pdfDoc.embedFont(StandardFonts.Helvetica),
    bold: await pdfDoc.embedFont(StandardFonts.HelveticaBold),
    italic: await pdfDoc.embedFont(StandardFonts.HelveticaOblique),
    mono: await pdfDoc.embedFont(StandardFonts.Courier),
  };

  // PAGE 1: Cover / Title Page
  const p1 = new PageBuilder(pdfDoc, fonts, 1, 'Cover');
  p1.page.drawRectangle({
    x: 0,
    y: PAGE_H - 14,
    width: PAGE_W,
    height: 14,
    color: rgb(0.15, 0.35, 0.72),
  });
  p1.y = PAGE_H - 150;
  p1.page.drawText('LUMEN STUDY EDITION  •  CS FUNDAMENTALS', {
    x: MARGIN_X,
    y: p1.y,
    size: 10.5,
    font: fonts.bold,
    color: rgb(0.15, 0.35, 0.72),
  });
  p1.y -= 42;
  p1.page.drawText('Fundamentals of', {
    x: MARGIN_X,
    y: p1.y,
    size: 34,
    font: fonts.bold,
    color: rgb(0.08, 0.1, 0.14),
  });
  p1.y -= 40;
  p1.page.drawText('Computer Science', {
    x: MARGIN_X,
    y: p1.y,
    size: 34,
    font: fonts.bold,
    color: rgb(0.08, 0.1, 0.14),
  });
  p1.y -= 28;
  p1.page.drawText('Algorithms, Data Structures, Memory Systems & Concurrency', {
    x: MARGIN_X,
    y: p1.y,
    size: 13.5,
    font: fonts.italic,
    color: rgb(0.35, 0.4, 0.48),
  });
  p1.y -= 40;
  p1.page.drawLine({
    start: { x: MARGIN_X, y: p1.y },
    end: { x: PAGE_W - MARGIN_X, y: p1.y },
    thickness: 1,
    color: rgb(0.84, 0.87, 0.92),
  });
  p1.y -= 34;
  p1.paragraph(
    'This companion textbook is bundled with Lumen so you can explore dark mode reading, semantic highlighting, Markdown + KaTeX math notes, bookmarks, split-view theorem pinning, full-text search, and active-recall flashcards immediately.'
  );
  p1.y -= 10;
  p1.section('Contents at a Glance');
  p1.table(
    ['Chapter', 'Topic', 'Page'],
    [
      ['Chapter 1', 'Asymptotic Analysis & Big-O Notation', '2'],
      ['Chapter 2', 'Arrays, Linked Lists & Hash Tables', '3'],
      ['Chapter 3', 'Trees, Heaps & Balanced Search Trees', '4'],
      ['Chapter 4', 'Graph Algorithms: BFS, DFS & Shortest Paths', '5'],
      ['Chapter 5', 'Dynamic Programming & Memoization', '6'],
      ['Chapter 6', 'Memory Hierarchy, Caches & Virtual Memory', '7'],
      ['Chapter 7', 'Concurrency, Locks & Deadlock Prevention', '8'],
    ],
    [100, 340, 60]
  );

  // PAGE 2: Chapter 1
  const p2 = new PageBuilder(pdfDoc, fonts, 2, 'Chapter 1: Asymptotic Analysis & Big-O Notation');
  p2.chapterHeader(1, 'Asymptotic Analysis & Big-O Notation');
  p2.paragraph(
    'When comparing algorithms, raw wall-clock execution time depends on hardware, compiler optimizations, and system load. Asymptotic analysis isolates how running time and memory usage scale as the input size n grows toward infinity.'
  );
  p2.callout(
    'DEFINITION 1.1 — BIG-O UPPER BOUND',
    'A function f(n) is in O(g(n)) if there exist positive constants c > 0 and n0 >= 1 such that 0 <= f(n) <= c * g(n) for all n >= n0. Intuitively, g(n) bounds the worst-case growth rate of f(n) up to a constant factor.'
  );
  p2.section('1.1 Common Complexity Classes');
  p2.table(
    ['Notation', 'Name', 'Typical Example'],
    [
      ['O(1)', 'Constant', 'Hash table lookup, array index access'],
      ['O(log n)', 'Logarithmic', 'Binary search, balanced BST lookup'],
      ['O(n)', 'Linear', 'Linear scan, BFS/DFS on sparse graphs'],
      ['O(n log n)', 'Linearithmic', 'Merge sort, heap sort, FFT'],
      ['O(n^2)', 'Quadratic', 'Insertion sort, naive all-pairs check'],
      ['O(2^n)', 'Exponential', 'Recursive subset enumeration'],
    ],
    [90, 110, 300]
  );
  p2.section('1.2 The Master Theorem');
  p2.paragraph(
    'Many divide-and-conquer algorithms obey a recurrence of the form T(n) = a * T(n / b) + f(n), where a >= 1 subproblems each have size n / b (b > 1), and f(n) is the cost of dividing and combining.'
  );
  p2.callout(
    'THEOREM 1.2 — MASTER THEOREM CASES',
    'Let c_crit = log_b(a). (1) If f(n) = O(n^(c_crit - e)), then T(n) = Theta(n^c_crit). (2) If f(n) = Theta(n^c_crit * log^k n), then T(n) = Theta(n^c_crit * log^(k+1) n). (3) If f(n) = Omega(n^(c_crit + e)) with regularity, then T(n) = Theta(f(n)).',
    rgb(0.45, 0.22, 0.72),
    rgb(0.96, 0.94, 1)
  );
  p2.paragraph(
    'For Merge Sort, a = 2, b = 2, and f(n) = Theta(n). Since c_crit = log_2(2) = 1, Case 2 applies with k = 0, yielding T(n) = Theta(n log n). Try pinning this page while reading Chapters 3 and 4!'
  );

  // PAGE 3: Chapter 2
  const p3 = new PageBuilder(pdfDoc, fonts, 3, 'Chapter 2: Arrays, Linked Lists & Hash Tables');
  p3.chapterHeader(2, 'Arrays, Linked Lists & Hash Tables');
  p3.paragraph(
    'Linear data structures form the foundation of memory layout in software engineering. Understanding their cache behavior and amortized bounds is essential before studying trees or graphs.'
  );
  p3.section('2.1 Dynamic Arrays & Amortized Analysis');
  p3.paragraph(
    'A contiguous array supports O(1) random access via base_addr + i * elem_size and enjoys outstanding spatial locality in CPU caches. When a dynamic array reaches capacity, doubling its allocation costs O(n) for that single resize, yet the amortized cost across n appends remains O(1).'
  );
  p3.callout(
    'KEY INSIGHT — ACCOUNTING METHOD',
    'Charge 3 credits per push: 1 credit pays for the immediate write, and 2 credits are saved to pay for moving both the new element and one older element during the next capacity doubling.'
  );
  p3.section('2.2 Hash Tables & Collision Resolution');
  p3.paragraph(
    'A hash table maps keys from a large universe U into m buckets using a hash function h(k). Under the Simple Uniform Hashing Assumption with load factor alpha = n / m, expected lookup, insertion, and deletion run in O(1 + alpha) time.'
  );
  p3.codeBlock('ALGORITHM 2.1 — OPEN ADDRESSING LINEAR PROBING LOOKUP', [
    'function hashGet(table, key):',
    '    m = table.capacity',
    '    idx = hash(key) mod m',
    '    for step from 0 to m - 1:',
    '        slot = table[(idx + step) mod m]',
    '        if slot is EMPTY:    return NOT_FOUND',
    '        if slot.key == key:  return slot.value',
    '    return NOT_FOUND',
  ]);
  p3.paragraph(
    'Separate chaining stores a linked list (or small dynamic array) per bucket and degrades gracefully as alpha grows. Open addressing keeps all entries inline in a single array for superior cache locality, but requires tombstones on deletion and careful resizing when alpha exceeds 0.7.'
  );

  // PAGE 4: Chapter 3
  const p4 = new PageBuilder(pdfDoc, fonts, 4, 'Chapter 3: Trees, Heaps & Balanced Search Trees');
  p4.chapterHeader(3, 'Trees, Heaps & Balanced Search Trees');
  p4.paragraph(
    'Hierarchical data structures organize keys so that search, predecessor, successor, and range queries execute in logarithmic time relative to the number of stored elements.'
  );
  p4.callout(
    'INVARIANT 3.1 — BINARY SEARCH TREE PROPERTY',
    'For every node x in a Binary Search Tree, all keys in the left subtree of x are strictly less than x.key, and all keys in the right subtree of x are greater than or equal to x.key. An in-order traversal visits all keys in sorted order in Theta(n) time.'
  );
  p4.section('3.1 Self-Balancing Trees (AVL & Red-Black)');
  p4.paragraph(
    'An unbalanced BST can degenerate into a linked list of height O(n) when keys arrive in sorted order. AVL trees enforce that left and right subtree heights differ by at most 1 via single and double rotations. Red-Black trees relax this slightly so the longest root-to-leaf path is at most twice the shortest, guaranteeing h <= 2 * log_2(n + 1) with fewer rotations on insert and delete.'
  );
  p4.section('3.2 Binary Heaps & Priority Queues');
  p4.paragraph(
    'A binary min-heap is a complete binary tree stored compactly in an array where every parent is less than or equal to its children. For 0-indexed node i: parent(i) = floor((i - 1) / 2), left(i) = 2i + 1, and right(i) = 2i + 2.'
  );
  p4.codeBlock('ALGORITHM 3.1 — MIN-HEAP SIFT-DOWN (HEAPIFY)', [
    'function siftDown(heap, i, n):',
    '    while true:',
    '        smallest = i',
    '        l = 2 * i + 1; r = 2 * i + 2',
    '        if l < n and heap[l] < heap[smallest]: smallest = l',
    '        if r < n and heap[r] < heap[smallest]: smallest = r',
    '        if smallest == i: break',
    '        swap(heap[i], heap[smallest])',
    '        i = smallest',
  ]);
  p4.paragraph(
    'Floyd bottom-up heap construction calls siftDown from index floor(n/2) - 1 down to 0, building a valid heap in O(n) linear time rather than O(n log n).'
  );

  // PAGE 5: Chapter 4
  const p5 = new PageBuilder(pdfDoc, fonts, 5, 'Chapter 4: Graph Algorithms');
  p5.chapterHeader(4, 'Graph Algorithms: BFS, DFS & Shortest Paths');
  p5.paragraph(
    'A graph G = (V, E) models pairwise relationships between vertices V connected by edges E. Adjacency lists require O(|V| + |E|) space and are ideal for sparse graphs, whereas adjacency matrices use O(|V|^2) space and offer O(1) edge existence checks.'
  );
  p5.section('4.1 Breadth-First Search vs Depth-First Search');
  p5.paragraph(
    'BFS explores vertices layer by layer using a FIFO queue, finding shortest paths in unweighted graphs in O(V + E) time. DFS explores as deep as possible using a stack or recursion, enabling cycle detection, topological sorting of DAGs, and Tarjan strongly connected components.'
  );
  p5.section('4.2 Dijkstra Shortest Path Algorithm');
  p5.callout(
    'PRECONDITION 4.1 — NON-NEGATIVE EDGE WEIGHTS',
    'Dijkstra algorithm requires all edge weights w(u, v) >= 0. Once a vertex u is extracted from the min-priority queue, its shortest-path distance dist[u] is permanently finalized. For graphs with negative edges, use Bellman-Ford in O(V * E) time.'
  );
  p5.codeBlock('ALGORITHM 4.1 — DIJKSTRA WITH BINARY MIN-HEAP', [
    'function dijkstra(G, source):',
    '    dist[v] = INFINITY for all v in G.V',
    '    dist[source] = 0',
    '    pq = MinHeap([(0, source)])',
    '    while pq is not empty:',
    '        (d, u) = pq.extractMin()',
    '        if d > dist[u]: continue',
    '        for each (v, weight) in G.adj[u]:',
    '            if dist[u] + weight < dist[v]:',
    '                dist[v] = dist[u] + weight',
    '                pq.insert((dist[v], v))',
    '    return dist',
  ]);
  p5.paragraph(
    'With a binary min-heap, Dijkstra runs in O((V + E) log V) time. With a Fibonacci heap, amortized decrease-key brings the bound to O(E + V log V).'
  );

  // PAGE 6: Chapter 5
  const p6 = new PageBuilder(pdfDoc, fonts, 6, 'Chapter 5: Dynamic Programming & Memoization');
  p6.chapterHeader(5, 'Dynamic Programming & Memoization');
  p6.paragraph(
    'Dynamic Programming (DP) transforms exponential brute-force recursion into polynomial-time algorithms whenever a problem exhibits two structural properties: optimal substructure and overlapping subproblems.'
  );
  p6.callout(
    'FRAMEWORK 5.1 — FOUR STEPS TO SOLVE ANY DP PROBLEM',
    '1. Define the state cleanly (what subproblem does dp[i][j] represent?). 2. Write the recurrence transition relating larger states to smaller states. 3. Identify base cases. 4. Choose evaluation order (top-down memoization vs bottom-up tabulation) and optimize space if only previous rows are needed.'
  );
  p6.section('5.1 0/1 Knapsack Recurrence');
  p6.paragraph(
    'Given n items with weights w[i] and values v[i], and a knapsack capacity W, let dp[i][c] denote the maximum value achievable using the first i items with total weight at most c:'
  );
  p6.codeBlock('RECURRENCE 5.1 — 0/1 KNAPSACK (SPACE-OPTIMIZED 1D)', [
    'dp = array of size (W + 1) initialized to 0',
    'for i from 0 to n - 1:',
    '    for c from W down to w[i]:   // iterate backwards!',
    '        dp[c] = max(dp[c], dp[c - w[i]] + v[i])',
    'return dp[W]',
  ]);
  p6.paragraph(
    'Iterating capacity c backwards ensures each item is considered at most once (0/1 Knapsack). Iterating forwards allows unlimited copies of each item (Unbounded Knapsack). Notice that time complexity O(n * W) is pseudo-polynomial because W is numeric rather than polynomial in its bit-length log2(W).'
  );

  // PAGE 7: Chapter 6
  const p7 = new PageBuilder(pdfDoc, fonts, 7, 'Chapter 6: Memory Hierarchy & Virtual Memory');
  p7.chapterHeader(6, 'Memory Hierarchy, Caches & Virtual Memory');
  p7.paragraph(
    'Modern CPUs execute billions of instructions per second, while main DRAM latency remains tens of nanoseconds. Hardware bridges this memory wall through a hierarchy of progressively smaller, faster SRAM caches exploiting temporal and spatial locality.'
  );
  p7.section('6.1 Typical Memory Latencies');
  p7.table(
    ['Level', 'Typical Size', 'Approx. Latency', 'Managed By'],
    [
      ['L1 Cache', '32 - 64 KB / core', '~1 ns (4 cycles)', 'Hardware'],
      ['L2 Cache', '256 KB - 1 MB / core', '~4 ns (12 cycles)', 'Hardware'],
      ['L3 Cache', '8 - 64 MB shared', '~15 ns (40 cycles)', 'Hardware'],
      ['Main DRAM', '16 - 128 GB', '~80 - 100 ns', 'OS + MMU'],
      ['NVMe SSD', '512 GB - 4 TB', '~20 - 100 us', 'OS / Filesystem'],
    ],
    [100, 130, 140, 130]
  );
  p7.section('6.2 Virtual Memory & The TLB');
  p7.paragraph(
    'Virtual memory provides each process with an isolated, contiguous address space. The Memory Management Unit (MMU) translates virtual page numbers (VPN) to physical frame numbers (PFN) using multi-level page tables stored in RAM.'
  );
  p7.callout(
    'SYSTEMS PRINCIPLE 6.1 — TRANSLATION LOOKASIDE BUFFER (TLB)',
    'Walking a 4-level page table on every memory load would quadruple DRAM latency. The TLB is a fast hardware cache of recent VPN -> PFN translations. Row-major array traversal maximizes both L1 cache-line hits (64-byte lines) and TLB hits (4 KB pages).'
  );

  // PAGE 8: Chapter 7
  const p8 = new PageBuilder(pdfDoc, fonts, 8, 'Chapter 7: Concurrency, Locks & Deadlocks');
  p8.chapterHeader(7, 'Concurrency, Locks & Deadlock Prevention');
  p8.paragraph(
    'Concurrent programs interleave multiple threads of execution over shared state. Without synchronization, non-atomic read-modify-write sequences cause race conditions whose outcomes depend on thread scheduling.'
  );
  p8.section('7.1 Mutual Exclusion & Condition Variables');
  p8.paragraph(
    'A mutex enforces mutual exclusion around a critical section so at most one thread modifies shared invariants at a time. Condition variables allow threads to sleep efficiently until a predicate becomes true — always re-check the predicate inside a while loop to guard against spurious wakeups.'
  );
  p8.codeBlock('PATTERN 7.1 — SAFE CONDITION VARIABLE WAIT', [
    'mutex.lock()',
    'while (!queue.isNotEmpty()):',
    '    condVar.wait(mutex)   // atomically releases lock & sleeps',
    'item = queue.pop()',
    'mutex.unlock()',
  ]);
  p8.section('7.2 Coffman Four Necessary Conditions for Deadlock');
  p8.callout(
    'THEOREM 7.1 — BREAKING ANY ONE CONDITION PREVENTS DEADLOCK',
    '1. Mutual Exclusion: resources cannot be shared. 2. Hold and Wait: a thread holds one lock while waiting for another. 3. No Preemption: locks cannot be forcibly taken away. 4. Circular Wait: a cycle of threads exists where each waits for the next. Ordering all locks globally by ID eliminates Circular Wait cleanly.',
    rgb(0.75, 0.18, 0.28),
    rgb(1, 0.94, 0.95)
  );
  p8.paragraph(
    'Congratulations on reaching the end of the Lumen CS Fundamentals sample textbook! Try exporting your highlights and notes to Markdown from the top toolbar, or launch the Flashcards deck to review everything you marked.'
  );

  addOutline(pdfDoc, [
    { title: 'Cover & Table of Contents', pageIndex: 0 },
    { title: 'Chapter 1: Asymptotic Analysis & Big-O Notation', pageIndex: 1 },
    { title: 'Chapter 2: Arrays, Linked Lists & Hash Tables', pageIndex: 2 },
    { title: 'Chapter 3: Trees, Heaps & Balanced Search Trees', pageIndex: 3 },
    { title: 'Chapter 4: Graph Algorithms: BFS, DFS & Shortest Paths', pageIndex: 4 },
    { title: 'Chapter 5: Dynamic Programming & Memoization', pageIndex: 5 },
    { title: 'Chapter 6: Memory Hierarchy & Virtual Memory', pageIndex: 6 },
    { title: 'Chapter 7: Concurrency, Locks & Deadlock Prevention', pageIndex: 7 },
  ]);

  fs.mkdirSync(path.dirname(OUTPUT_PATH), { recursive: true });
  const pdfBytes = await pdfDoc.save();
  fs.writeFileSync(OUTPUT_PATH, pdfBytes);
  console.log(`Generated sample CS textbook PDF: ${OUTPUT_PATH} (${pdfBytes.length} bytes)`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
