import React, { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, X, ZoomIn, ZoomOut } from 'lucide-react';

export function ResultLightbox({ results, activeIndex, onChangeIndex, onClose }) {
  const [zoomed, setZoomed] = useState(false);

  const current = results[activeIndex];

  useEffect(() => {
    setZoomed(false);
  }, [activeIndex]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') {
        onChangeIndex((activeIndex + 1) % results.length);
      }
      if (e.key === 'ArrowLeft') {
        onChangeIndex((activeIndex - 1 + results.length) % results.length);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [activeIndex, results.length, onChangeIndex, onClose]);

  if (!current) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-ink/85 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6 ff-fade-in"
      role="dialog"
      aria-modal="true"
      aria-label={current.label}
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl bg-cream border border-sand rounded-2xl overflow-hidden flex flex-col max-h-[92vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top bar */}
        <div className="px-5 py-4 bg-white border-b border-sand flex items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="text-xs font-medium text-ink-muted truncate">
              {current.label}
              <span aria-hidden="true" className="mx-1.5">·</span>
              <span className="font-mono tabular-nums text-royal font-semibold">
                {current.clbRange}
              </span>
            </p>
            <h3 className="font-display text-lg sm:text-xl font-semibold text-royal truncate">
              {current.headlineScore}
            </h3>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              onClick={() => setZoomed((z) => !z)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-sand bg-cream-soft text-xs font-semibold text-royal hover:border-royal transition-colors whitespace-nowrap shrink-0"
              aria-label={zoomed ? 'Fit image to screen' : 'Zoom in on result sheet'}
            >
              {zoomed ? <ZoomOut className="w-3.5 h-3.5" /> : <ZoomIn className="w-3.5 h-3.5" />}
              <span className="hidden sm:inline">{zoomed ? 'Fit' : 'Zoom'}</span>
            </button>
            <button
              onClick={onClose}
              aria-label="Close result preview"
              className="p-2 rounded-lg text-ink-muted hover:text-royal hover:bg-cream-soft transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Image inspection viewport */}
        <div className="flex-1 overflow-auto bg-white p-4 sm:p-6 flex items-center justify-center min-h-[280px]">
          <img
            src={current.imageUrl}
            alt={current.imageAlt}
            referrerPolicy="no-referrer"
            onClick={() => setZoomed((z) => !z)}
            className={`rounded-lg border border-sand transition-transform duration-200 cursor-zoom-in ${
              zoomed ? 'scale-125 sm:scale-150 origin-top cursor-zoom-out' : 'max-h-[60vh] w-auto object-contain'
            }`}
          />
        </div>

        {/* Footer switcher */}
        <div className="px-5 py-3.5 bg-cream-soft border-t border-sand flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-xs text-ink-muted leading-relaxed max-w-xl">
            {current.summary}
          </p>
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => onChangeIndex((activeIndex - 1 + results.length) % results.length)}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-sand bg-white text-xs font-semibold text-royal hover:border-royal transition-colors whitespace-nowrap shrink-0"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              Prev
            </button>
            <span className="font-mono tabular-nums text-xs text-ink-muted px-1">
              {activeIndex + 1} / {results.length}
            </span>
            <button
              onClick={() => onChangeIndex((activeIndex + 1) % results.length)}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-sand bg-white text-xs font-semibold text-royal hover:border-royal transition-colors whitespace-nowrap shrink-0"
            >
              Next
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
