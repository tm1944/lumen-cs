import React, { useEffect, useRef, useState } from 'react';
import { pdfjsLib, type PdfDocProxy } from '../utils/pdf';
import {
  HIGHLIGHT_CATEGORIES,
  type Highlight,
  type NormalizedRect,
  type ReadingTheme,
} from '../types/lumen';

export interface TextSelectionDraft {
  page: number;
  text: string;
  rects: NormalizedRect[];
  anchorX: number;
  anchorY: number;
}

interface PdfPageViewProps {
  pdfDoc: PdfDocProxy;
  pageNumber: number;
  scale: number;
  theme: ReadingTheme;
  peekOriginal: boolean;
  highlights: Highlight[];
  activeHighlightId: string | null;
  onTextSelected?: (draft: TextSelectionDraft) => void;
  onHighlightClick?: (highlight: Highlight, rect: DOMRect) => void;
  compact?: boolean;
}

export const PdfPageView: React.FC<PdfPageViewProps> = ({
  pdfDoc,
  pageNumber,
  scale,
  theme,
  peekOriginal,
  highlights,
  activeHighlightId,
  onTextSelected,
  onHighlightClick,
  compact = false,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const textLayerRef = useRef<HTMLDivElement>(null);
  const [dimensions, setDimensions] = useState<{ width: number; height: number }>({
    width: 612 * scale,
    height: 792 * scale,
  });
  const [rendering, setRendering] = useState(true);

  useEffect(() => {
    let cancelled = false;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let renderTask: any = null;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let textLayer: any = null;

    async function renderPage() {
      setRendering(true);
      try {
        const page = await pdfDoc.getPage(pageNumber);
        if (cancelled) return;

        const viewport = page.getViewport({ scale });
        setDimensions({ width: viewport.width, height: viewport.height });

        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        const dpr = window.devicePixelRatio || 1;
        canvas.width = Math.floor(viewport.width * dpr);
        canvas.height = Math.floor(viewport.height * dpr);
        canvas.style.width = `${viewport.width}px`;
        canvas.style.height = `${viewport.height}px`;

        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        renderTask = page.render({ canvasContext: ctx, viewport });
        await renderTask.promise;
        if (cancelled) return;

        // Render selectable text layer
        const textLayerDiv = textLayerRef.current;
        if (textLayerDiv) {
          textLayerDiv.innerHTML = '';
          textLayerDiv.style.setProperty('--scale-factor', String(viewport.scale));
          const textContent = await page.getTextContent();
          if (cancelled) return;

          textLayer = new pdfjsLib.TextLayer({
            textContentSource: textContent,
            container: textLayerDiv,
            viewport,
          });
          await textLayer.render();
        }
      } catch (err) {
        // Ignore cancellation errors during rapid page/zoom changes
        if (
          err &&
          typeof err === 'object' &&
          'name' in err &&
          (err as { name: string }).name === 'RenderingCancelledException'
        ) {
          return;
        }
      } finally {
        if (!cancelled) setRendering(false);
      }
    }

    renderPage();

    return () => {
      cancelled = true;
      try {
        renderTask?.cancel();
      } catch {
        // ignore
      }
      try {
        textLayer?.cancel();
      } catch {
        // ignore
      }
    };
  }, [pdfDoc, pageNumber, scale]);

  const handleMouseUp = () => {
    if (!onTextSelected || !containerRef.current) return;
    const selection = window.getSelection();
    if (!selection || selection.isCollapsed) return;

    const text = selection.toString().trim();
    if (!text) return;

    const range = selection.getRangeAt(0);
    if (!containerRef.current.contains(range.commonAncestorContainer)) return;

    const containerRect = containerRef.current.getBoundingClientRect();
    const rawRects = Array.from(range.getClientRects()).filter(
      (r) => r.width > 1 && r.height > 1
    );
    if (rawRects.length === 0) return;

    // Normalize rects into [0, 1] page coordinates so highlights survive any zoom level
    const rects: NormalizedRect[] = rawRects.map((r) => ({
      x: Math.max(0, (r.left - containerRect.left) / containerRect.width),
      y: Math.max(0, (r.top - containerRect.top) / containerRect.height),
      width: Math.min(1, r.width / containerRect.width),
      height: Math.min(1, r.height / containerRect.height),
    }));

    const firstRect = rawRects[0];
    const anchorX = firstRect.left + firstRect.width / 2;
    const anchorY = firstRect.top;

    onTextSelected({
      page: pageNumber,
      text,
      rects,
      anchorX,
      anchorY,
    });
  };

  const handleContainerClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!onHighlightClick || !containerRef.current) return;
    const selection = window.getSelection();
    if (selection && !selection.isCollapsed && selection.toString().trim().length > 0) {
      return;
    }

    const containerRect = containerRef.current.getBoundingClientRect();
    const normX = (e.clientX - containerRect.left) / containerRect.width;
    const normY = (e.clientY - containerRect.top) / containerRect.height;

    const hit = highlights.find((hl) =>
      hl.rects.some(
        (r) =>
          normX >= r.x - 0.004 &&
          normX <= r.x + r.width + 0.004 &&
          normY >= r.y - 0.004 &&
          normY <= r.y + r.height + 0.004
      )
    );

    if (hit) {
      const r = hit.rects[0];
      const fakeRect = new DOMRect(
        containerRect.left + r.x * containerRect.width,
        containerRect.top + r.y * containerRect.height,
        r.width * containerRect.width,
        r.height * containerRect.height
      );
      onHighlightClick(hit, fakeRect);
    }
  };

  const isDarkCanvas = theme === 'dark' || theme === 'midnight';
  const canvasFilterClass = peekOriginal
    ? 'pdf-canvas-light'
    : theme === 'sepia'
      ? 'pdf-canvas-sepia'
      : theme === 'dark'
        ? 'pdf-canvas-dark'
        : theme === 'midnight'
          ? 'pdf-canvas-midnight'
          : 'pdf-canvas-light';

  return (
    <div
      ref={containerRef}
      onMouseUp={handleMouseUp}
      onClick={handleContainerClick}
      data-page-number={pageNumber}
      style={{ width: dimensions.width, height: dimensions.height }}
      className={`relative mx-auto select-text overflow-hidden rounded-md transition-shadow duration-200 ${
        compact
          ? 'shadow-md ring-1 ring-[var(--lumen-border)]'
          : 'shadow-[0_12px_40px_rgba(0,0,0,0.35)] ring-1 ring-[var(--lumen-border)]'
      }`}
    >
      {/* PDF Canvas with smart reading filter */}
      <canvas
        ref={canvasRef}
        className={`block transition-[filter] duration-200 ${canvasFilterClass}`}
      />

      {/* Warm cream paper tint for Sepia mode (since CSS sepia() leaves pure white untinted) */}
      {theme === 'sepia' && !peekOriginal && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-[5]"
          style={{
            backgroundColor: 'rgba(238, 220, 182, 0.38)',
            mixBlendMode: 'multiply',
          }}
        />
      )}

      {/* Semantic Highlight Overlays (un-inverted, always vibrant) */}
      <div className="pointer-events-none absolute inset-0 z-10">
        {highlights.map((hl) => {
          const cat = HIGHLIGHT_CATEGORIES[hl.category];
          const isActive = hl.id === activeHighlightId;
          return hl.rects.map((rect, idx) => (
            <button
              key={`${hl.id}-${idx}`}
              type="button"
              aria-label={`Highlight: ${hl.text.slice(0, 40)}`}
              onClick={(e) => {
                e.stopPropagation();
                onHighlightClick?.(hl, e.currentTarget.getBoundingClientRect());
              }}
              style={{
                left: `${rect.x * 100}%`,
                top: `${rect.y * 100}%`,
                width: `${rect.width * 100}%`,
                height: `${rect.height * 100}%`,
                backgroundColor: cat.overlayBg,
                mixBlendMode: isDarkCanvas && !peekOriginal ? 'screen' : 'multiply',
                outline: isActive ? `2px solid ${cat.swatch}` : 'none',
              }}
              className="pointer-events-auto absolute cursor-pointer rounded-[2px] transition-opacity hover:opacity-90"
              title={hl.note ? `Note: ${hl.note}` : `${cat.label} — Click to edit`}
            />
          ));
        })}
      </div>

      {/* Selectable PDF Text Layer */}
      <div ref={textLayerRef} className="lumen-text-layer" />

      {rendering && (
        <div className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center bg-[var(--lumen-surface)]/40 backdrop-blur-[1px]">
          <div className="h-5 w-5 animate-spin rounded-full border-2 border-[var(--lumen-accent)] border-t-transparent" />
        </div>
      )}
    </div>
  );
};
