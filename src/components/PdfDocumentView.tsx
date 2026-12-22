import React, { useEffect, useRef, useState } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { Loader2 } from 'lucide-react';

pdfjsLib.GlobalWorkerOptions.workerSrc = workerUrl;

interface PdfDocumentViewProps {
  url: string;
  title: string;
}

// Draws every PDF page to a canvas so the document shows inside the app,
// including on phones where browsers do not open PDFs in iframes.
export const PdfDocumentView: React.FC<PdfDocumentViewProps> = ({ url, title }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [numPages, setNumPages] = useState(0);

  useEffect(() => {
    let cancelled = false;
    let doc: any = null;

    const render = async () => {
      setLoading(true);
      setError(null);
      setNumPages(0);
      const container = containerRef.current;
      if (!container) return;
      container.innerHTML = '';
      try {
        const res = await fetch(url);
        if (!res.ok) throw new Error('file');
        const data = await res.arrayBuffer();
        doc = await pdfjsLib.getDocument({ data }).promise;
        if (cancelled) {
          doc.destroy();
          return;
        }
        setNumPages(doc.numPages);
        const cssWidth = Math.max(240, Math.min(container.clientWidth - 24, 920));
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        for (let i = 1; i <= doc.numPages; i++) {
          const page = await doc.getPage(i);
          if (cancelled) return;
          const base = page.getViewport({ scale: 1 });
          const scale = Math.max(0.5, cssWidth / base.width);
          const viewport = page.getViewport({ scale: scale * dpr });
          const canvas = document.createElement('canvas');
          canvas.width = Math.floor(viewport.width);
          canvas.height = Math.floor(viewport.height);
          canvas.style.width = `${Math.floor(viewport.width / dpr)}px`;
          canvas.style.height = `${Math.floor(viewport.height / dpr)}px`;
          canvas.className = 'bg-white shadow-xs rounded-lg mx-auto block';
          canvas.setAttribute('aria-label', `${title} page ${i}`);
          container.appendChild(canvas);
          const ctx = canvas.getContext('2d');
          if (!ctx) continue;
          await page.render({ canvas, canvasContext: ctx, viewport }).promise;
        }
        if (!cancelled) setLoading(false);
      } catch {
        if (!cancelled) {
          setError('Could not show this PDF inside the page. Use Download or Open in new tab.');
          setLoading(false);
        }
      }
    };

    render();
    return () => {
      cancelled = true;
      try {
        if (doc) doc.destroy();
      } catch {
        // already closed
      }
    };
  }, [url, title]);

  return (
    <div className="w-full h-full overflow-auto p-3 sm:p-4">
      {loading && !error && (
        <div className="flex items-center justify-center gap-2 py-10 text-xs text-gray-500">
          <Loader2 className="w-4 h-4 animate-spin" />
          <span>Loading document...</span>
        </div>
      )}
      {error && (
        <div className="max-w-sm mx-auto mt-10 p-4 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-xs text-center">
          {error}
        </div>
      )}
      <div ref={containerRef} className="space-y-3" />
      {!loading && !error && numPages > 0 && (
        <p className="text-[11px] text-gray-400 text-center pt-3">
          {numPages} {numPages === 1 ? 'page' : 'pages'}
        </p>
      )}
    </div>
  );
};
