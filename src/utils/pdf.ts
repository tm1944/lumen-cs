import * as pdfjsLib from 'pdfjs-dist';
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import type { OutlineNode, SearchMatch } from '../types/lumen';

pdfjsLib.GlobalWorkerOptions.workerSrc = workerUrl;

export type PdfDocProxy = pdfjsLib.PDFDocumentProxy;
export type PdfPageProxy = pdfjsLib.PDFPageProxy;

export async function loadPdfDocument(data: ArrayBuffer): Promise<PdfDocProxy> {
  // Clone buffer so PDF.js worker transfer never detaches stored ArrayBuffer
  const copy = new Uint8Array(data.slice(0));
  const loadingTask = pdfjsLib.getDocument({ data: copy });
  return loadingTask.promise;
}

export async function renderCoverThumbnail(pdfDoc: PdfDocProxy): Promise<string | undefined> {
  try {
    const page = await pdfDoc.getPage(1);
    const viewport = page.getViewport({ scale: 0.55 });
    const canvas = document.createElement('canvas');
    canvas.width = Math.floor(viewport.width);
    canvas.height = Math.floor(viewport.height);
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    await page.render({ canvasContext: ctx, viewport }).promise;
    return canvas.toDataURL('image/jpeg', 0.8);
  } catch {
    return undefined;
  }
}

async function resolveDestPage(
  pdfDoc: PdfDocProxy,
  dest: string | unknown[] | null | undefined
): Promise<number | null> {
  try {
    if (!dest) return null;
    let resolved: string | unknown[] | null | undefined = dest;
    if (typeof resolved === 'string') {
      resolved = await pdfDoc.getDestination(resolved);
    }
    if (Array.isArray(resolved) && resolved[0]) {
      const ref = resolved[0];
      if (typeof ref === 'number') return ref + 1;
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const pageIndex = await pdfDoc.getPageIndex(ref as any);
      return pageIndex + 1;
    }
  } catch {
    return null;
  }
  return null;
}

export async function extractOutline(pdfDoc: PdfDocProxy): Promise<OutlineNode[]> {
  try {
    const raw = await pdfDoc.getOutline();
    if (!raw || raw.length === 0) return [];

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const walk = async (items: any[]): Promise<OutlineNode[]> => {
      const out: OutlineNode[] = [];
      for (const item of items) {
        const page = await resolveDestPage(pdfDoc, item.dest);
        const children = item.items?.length ? await walk(item.items) : [];
        out.push({
          title: item.title || 'Untitled Section',
          page,
          items: children,
        });
      }
      return out;
    };

    return walk(raw);
  } catch {
    return [];
  }
}

export async function searchPdfText(
  pdfDoc: PdfDocProxy,
  query: string,
  maxMatches = 120
): Promise<SearchMatch[]> {
  const needle = query.trim().toLowerCase();
  if (!needle) return [];

  const matches: SearchMatch[] = [];

  for (let pageNum = 1; pageNum <= pdfDoc.numPages; pageNum++) {
    const page = await pdfDoc.getPage(pageNum);
    const content = await page.getTextContent();
    const fullText = content.items
      .map((item) => ('str' in item ? item.str : ''))
      .join(' ')
      .replace(/\s+/g, ' ');

    const lower = fullText.toLowerCase();
    let idx = 0;
    let matchIndex = 0;

    while ((idx = lower.indexOf(needle, idx)) !== -1) {
      const start = Math.max(0, idx - 42);
      const end = Math.min(fullText.length, idx + needle.length + 58);
      const prefix = start > 0 ? '…' : '';
      const suffix = end < fullText.length ? '…' : '';
      matches.push({
        page: pageNum,
        snippet: `${prefix}${fullText.slice(start, end)}${suffix}`,
        matchIndex,
        query: query.trim(),
      });
      matchIndex++;
      idx += needle.length;
      if (matches.length >= maxMatches) return matches;
    }
  }

  return matches;
}

export { pdfjsLib };
