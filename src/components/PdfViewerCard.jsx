import React, { useEffect, useRef, useState } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import {
  ChevronLeft,
  ChevronRight,
  Download,
  ExternalLink,
  FileText,
  RefreshCw,
  ShieldCheck,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  formatFileSize,
  formatLessonPdfFileName,
  formatLessonPdfName,
  loadPdfData,
} from '../lib/pdfStorage';
import { useAuth } from '../context/AuthContext';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

function drawWatermarkOverlay(ctx, width, height, watermarkPrimary, watermarkSecondary) {
  if (!watermarkPrimary && !watermarkSecondary) return;
  ctx.save();

  // Diagonal tiled translucent watermark baked directly into canvas pixels
  const fontSize = Math.max(11, Math.min(18, Math.round(width / 46)));
  const lineGap = fontSize + 5;
  const tileW = Math.max(220, Math.round(width / 2.2));
  const tileH = Math.max(130, Math.round(height / 5.5));

  ctx.translate(width / 2, height / 2);
  ctx.rotate((-26 * Math.PI) / 180);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const cols = Math.ceil((width + height) / tileW) + 1;
  const rows = Math.ceil((width + height) / tileH) + 1;

  for (let r = -rows; r <= rows; r += 1) {
    for (let c = -cols; c <= cols; c += 1) {
      const x = c * tileW + (r % 2 === 0 ? 0 : tileW / 2);
      const y = r * tileH;
      ctx.fillStyle = 'rgba(27, 47, 107, 0.10)';
      ctx.font = `600 ${fontSize}px system-ui, -apple-system, sans-serif`;
      if (watermarkPrimary) {
        ctx.fillText(watermarkPrimary, x, y);
      }
      if (watermarkSecondary) {
        ctx.font = `500 ${Math.max(10, fontSize - 2)}px system-ui, -apple-system, sans-serif`;
        ctx.fillStyle = 'rgba(27, 47, 107, 0.09)';
        ctx.fillText(watermarkSecondary, x, y + lineGap);
      }
    }
  }
  ctx.restore();

  // Crisp subtle footer stamp at the bottom edge of every page
  ctx.save();
  const stampSize = Math.max(9, Math.min(11, Math.round(width / 72)));
  ctx.font = `500 ${stampSize}px system-ui, -apple-system, sans-serif`;
  ctx.fillStyle = 'rgba(27, 47, 107, 0.42)';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'bottom';
  const footerText = `Franco Flow · Licensed to ${watermarkSecondary || watermarkPrimary} · Single-device protected copy`;
  ctx.fillText(footerText, width / 2, height - 8);
  ctx.restore();
}

function PdfPageCanvas({
  pdfDoc,
  pageNumber,
  containerWidth,
  zoom,
  watermarkPrimary,
  watermarkSecondary,
  disableContext,
}) {
  const canvasRef = useRef(null);

  useEffect(() => {
    let cancelled = false;
    let renderTask = null;

    const renderPage = async () => {
      try {
        const page = await pdfDoc.getPage(pageNumber);
        if (cancelled) return;

        const baseViewport = page.getViewport({ scale: 1 });
        const targetWidth = Math.max(260, (containerWidth || 720) - 24);
        const fitScale = targetWidth / baseViewport.width;
        const cssScale = fitScale * zoom;
        const outputScale = Math.min(window.devicePixelRatio || 1, 2);

        const viewport = page.getViewport({ scale: cssScale });
        const canvas = canvasRef.current;
        if (!canvas || cancelled) return;

        canvas.width = Math.floor(viewport.width * outputScale);
        canvas.height = Math.floor(viewport.height * outputScale);
        canvas.style.width = `${Math.floor(viewport.width)}px`;
        canvas.style.height = `${Math.floor(viewport.height)}px`;

        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.setTransform(outputScale, 0, 0, outputScale, 0, 0);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, viewport.width, viewport.height);

        const renderParams = {
          canvas,
          canvasContext: ctx,
          viewport,
          intent: 'print',
          background: '#ffffff',
        };
        if (pdfjsLib.AnnotationMode?.ENABLE !== undefined) {
          renderParams.annotationMode = pdfjsLib.AnnotationMode.ENABLE;
        }

        renderTask = page.render(renderParams);
        await renderTask.promise;

        if (!cancelled && (watermarkPrimary || watermarkSecondary)) {
          drawWatermarkOverlay(
            ctx,
            viewport.width,
            viewport.height,
            watermarkPrimary,
            watermarkSecondary
          );
        }
      } catch (err) {
        if (err?.name !== 'RenderingCancelledException') {
          // Individual page render failure is ignored cleanly if cancelled
        }
      }
    };

    renderPage();

    return () => {
      cancelled = true;
      if (renderTask) {
        try {
          renderTask.cancel();
        } catch {
          // Ignore cancel errors
        }
      }
    };
  }, [pdfDoc, pageNumber, containerWidth, zoom, watermarkPrimary, watermarkSecondary]);

  return (
    <div
      data-pdf-page={pageNumber}
      onContextMenu={disableContext ? (e) => e.preventDefault() : undefined}
      className="bg-white border border-sand rounded-lg shadow-sm overflow-hidden mx-auto w-fit max-w-full select-none"
    >
      <canvas
        ref={canvasRef}
        draggable={false}
        className="block max-w-full h-auto pointer-events-none"
      />
    </div>
  );
}

export function PdfViewerCard({
  lessonId,
  kind,
  sessionNumber,
  fileName,
  fileSize,
  totalChunks,
  label,
}) {
  const { user, profile, isAdmin } = useAuth();
  const viewerRef = useRef(null);
  const [blobUrl, setBlobUrl] = useState('');
  const [pdfDoc, setPdfDoc] = useState(null);
  const [numPages, setNumPages] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [zoom, setZoom] = useState(1);
  const [containerWidth, setContainerWidth] = useState(720);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  const displayName = sessionNumber
    ? formatLessonPdfName({ sessionNumber, kind })
    : (fileName || `${kind}-document`).replace(/\.pdf$/i, '');
  const downloadName = sessionNumber
    ? formatLessonPdfFileName({ sessionNumber, kind })
    : fileName || `${kind}-document.pdf`;

  const watermarkPrimary = !isAdmin
    ? (profile?.displayName || user?.displayName || 'Franco Flow Student').slice(0, 60)
    : '';
  const watermarkSecondary = !isAdmin
    ? (user?.email || profile?.email || 'Protected Copy').slice(0, 80)
    : '';

  useEffect(() => {
    const el = viewerRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return undefined;

    const updateWidth = () => {
      const next = el.clientWidth;
      if (next > 0) setContainerWidth(next);
    };
    updateWidth();

    const observer = new ResizeObserver(updateWidth);
    observer.observe(el);
    return () => observer.disconnect();
  }, [loading]);

  useEffect(() => {
    let active = true;
    let createdUrl = '';
    let loadingTask = null;
    let loadedDoc = null;

    setLoading(true);
    setError('');
    setBlobUrl('');
    setPdfDoc(null);
    setNumPages(0);
    setCurrentPage(1);

    const load = async () => {
      try {
        const { bytes, blobUrl: nextUrl } = await loadPdfData({
          lessonId,
          kind,
          totalChunks,
        });
        if (!active) {
          URL.revokeObjectURL(nextUrl);
          return;
        }
        createdUrl = nextUrl;
        setBlobUrl(nextUrl);

        // Pass a copy because pdf.js transfers the buffer to its worker.
        // Include bundled cMaps, standard fonts, ICC profiles, and WASM decoders
        // so embedded logos, CMYK/ICC images, and watermarks render accurately.
        loadingTask = pdfjsLib.getDocument({
          data: bytes.slice(),
          cMapUrl: '/pdfjs/cmaps/',
          cMapPacked: true,
          standardFontDataUrl: '/pdfjs/standard_fonts/',
          iccUrl: '/pdfjs/iccs/',
          wasmUrl: '/pdfjs/wasm/',
          useSystemFonts: true,
        });
        const docInstance = await loadingTask.promise;
        if (!active) {
          if (typeof docInstance?.destroy === 'function') {
            await docInstance.destroy();
          } else if (typeof docInstance?.cleanup === 'function') {
            await docInstance.cleanup();
          }
          return;
        }
        loadedDoc = docInstance;
        setPdfDoc(docInstance);
        setNumPages(docInstance.numPages);
      } catch (err) {
        if (!active) return;
        setError(
          err instanceof Error
            ? err.message
            : 'Unable to load this PDF. Please check your access and retry.'
        );
      } finally {
        if (active) setLoading(false);
      }
    };

    load();

    return () => {
      active = false;
      if (loadedDoc && typeof loadedDoc.cleanup === 'function') {
        Promise.resolve(loadedDoc.cleanup()).catch(() => {});
      }
      if (loadingTask && typeof loadingTask.destroy === 'function') {
        Promise.resolve(loadingTask.destroy()).catch(() => {});
      }
      if (createdUrl) {
        URL.revokeObjectURL(createdUrl);
      }
    };
  }, [lessonId, kind, totalChunks, reloadKey]);

  const jumpToPage = (targetPage) => {
    const clamped = Math.min(Math.max(1, targetPage), Math.max(1, numPages));
    setCurrentPage(clamped);
    const container = viewerRef.current;
    if (!container) return;
    const pageEl = container.querySelector(`[data-pdf-page="${clamped}"]`);
    if (pageEl) {
      pageEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleScroll = () => {
    const container = viewerRef.current;
    if (!container || numPages <= 1) return;
    const containerTop = container.getBoundingClientRect().top;
    let closest = currentPage;
    let minDist = Infinity;
    container.querySelectorAll('[data-pdf-page]').forEach((node) => {
      const rect = node.getBoundingClientRect();
      const dist = Math.abs(rect.top - containerTop - 16);
      if (dist < minDist) {
        minDist = dist;
        closest = Number(node.getAttribute('data-pdf-page')) || 1;
      }
    });
    if (closest !== currentPage) setCurrentPage(closest);
  };

  return (
    <div className="border border-sand rounded-xl overflow-hidden bg-white">
      {/* Header Bar */}
      <div className="px-4 py-3 bg-cream-soft/70 border-b border-sand flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-royal-soft text-royal flex items-center justify-center shrink-0">
            <FileText className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-muted">
              {label}
            </p>
            <p className="text-sm font-semibold text-royal truncate" title={displayName}>
              {displayName}
              {fileSize ? (
                <span className="ml-2 text-xs font-normal text-ink-subtle font-mono tabular-nums">
                  {formatFileSize(fileSize)}
                </span>
              ) : null}
            </p>
          </div>
        </div>

        {isAdmin && blobUrl ? (
          <div className="flex items-center gap-2 shrink-0">
            <a
              href={blobUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-sand bg-white text-xs font-semibold text-royal hover:border-royal transition-colors"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              Open
            </a>
            <a
              href={blobUrl}
              download={downloadName}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-royal text-white text-xs font-semibold hover:bg-royal-dark transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              Download
            </a>
          </div>
        ) : !isAdmin && blobUrl ? (
          <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-ink-muted shrink-0">
            <ShieldCheck className="w-3.5 h-3.5 text-pine" />
            Protected View · Watermarked
          </span>
        ) : null}
      </div>

      {/* Viewer Body */}
      {loading ? (
        <div className="p-8 space-y-3 bg-cream/30">
          <div className="h-4 bg-sand/60 rounded w-1/3 animate-pulse" />
          <div className="h-64 bg-sand/40 rounded-lg animate-pulse" />
          <p className="text-xs text-ink-muted text-center">Rendering PDF preview...</p>
        </div>
      ) : error ? (
        <div className="p-8 text-center space-y-3 bg-cream/30">
          <p className="text-sm text-crimson-dark font-medium">{error}</p>
          <button
            type="button"
            onClick={() => setReloadKey((k) => k + 1)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-sand bg-white text-xs font-semibold text-royal hover:border-royal transition-colors"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Retry Loading PDF
          </button>
        </div>
      ) : pdfDoc ? (
        <div>
          {/* Compact Page & Zoom Toolbar */}
          <div className="px-4 py-2 bg-white border-b border-sand flex flex-wrap items-center justify-between gap-2 text-xs text-ink-muted">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={currentPage <= 1}
                onClick={() => jumpToPage(currentPage - 1)}
                className="p-1 rounded border border-sand hover:border-royal hover:text-royal disabled:opacity-35 transition-colors"
                aria-label="Previous page"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              <span className="font-mono tabular-nums font-medium text-ink px-1">
                Page {currentPage} / {numPages}
              </span>
              <button
                type="button"
                disabled={currentPage >= numPages}
                onClick={() => jumpToPage(currentPage + 1)}
                className="p-1 rounded border border-sand hover:border-royal hover:text-royal disabled:opacity-35 transition-colors"
                aria-label="Next page"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={zoom <= 0.75}
                onClick={() => setZoom((z) => Math.max(0.75, Number((z - 0.25).toFixed(2))))}
                className="p-1 rounded border border-sand hover:border-royal hover:text-royal disabled:opacity-35 transition-colors"
                aria-label="Zoom out"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <span className="font-mono tabular-nums w-12 text-center text-ink">
                {Math.round(zoom * 100)}%
              </span>
              <button
                type="button"
                disabled={zoom >= 2}
                onClick={() => setZoom((z) => Math.min(2, Number((z + 0.25).toFixed(2))))}
                className="p-1 rounded border border-sand hover:border-royal hover:text-royal disabled:opacity-35 transition-colors"
                aria-label="Zoom in"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Scrollable Rendered Pages */}
          <div
            ref={viewerRef}
            onScroll={handleScroll}
            onContextMenu={!isAdmin ? (e) => e.preventDefault() : undefined}
            className="bg-cream/50 p-3 sm:p-4 max-h-[720px] overflow-auto space-y-4 select-none print:hidden"
          >
            {Array.from({ length: numPages }, (_, idx) => (
              <PdfPageCanvas
                key={idx + 1}
                pdfDoc={pdfDoc}
                pageNumber={idx + 1}
                containerWidth={containerWidth}
                zoom={zoom}
                watermarkPrimary={watermarkPrimary}
                watermarkSecondary={watermarkSecondary}
                disableContext={!isAdmin}
              />
            ))}
          </div>
          {!isAdmin && (
            <div className="hidden print:block p-8 text-center text-sm text-ink-muted">
              Printing is disabled for protected Franco Flow lesson documents.
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
}
