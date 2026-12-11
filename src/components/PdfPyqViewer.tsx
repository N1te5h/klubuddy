import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Bookmark,
  ChevronLeft,
  ChevronRight,
  Download,
  ExternalLink,
  Maximize2,
  Minimize2,
  Search,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import * as pdfjsLib from 'pdfjs-dist';
import workerSrc from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

pdfjsLib.GlobalWorkerOptions.workerSrc = workerSrc;

interface PdfPyqViewerProps {
  fileUrl: string;
  fileName: string;
  fileType: 'pdf' | 'image';
  title: string;
  isBookmarked?: boolean;
  onToggleBookmark?: () => void;
}

export function PdfPyqViewer({
  fileUrl,
  fileName,
  fileType,
  title,
  isBookmarked = false,
  onToggleBookmark,
}: PdfPyqViewerProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const [pdfDoc, setPdfDoc] = useState<pdfjsLib.PDFDocumentProxy | null>(null);
  const [numPages, setNumPages] = useState(1);
  const [pageNumber, setPageNumber] = useState(1);
  const [zoom, setZoom] = useState(1.1);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [matchingPages, setMatchingPages] = useState<number[]>([]);
  const [searching, setSearching] = useState(false);

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  useEffect(() => {
    if (fileType !== 'pdf' || !fileUrl) {
      setPdfDoc(null);
      setNumPages(1);
      setPageNumber(1);
      setErrorMsg(null);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setErrorMsg(null);

    const loadingTask = pdfjsLib.getDocument({ url: fileUrl });
    loadingTask.promise
      .then((docProxy) => {
        if (cancelled) {
          void loadingTask.destroy();
          return;
        }
        setPdfDoc(docProxy);
        setNumPages(docProxy.numPages);
        setPageNumber(1);
        setLoading(false);
      })
      .catch((err) => {
        if (cancelled) return;
        setLoading(false);
        setErrorMsg(
          err instanceof Error
            ? err.message
            : 'Unable to render PDF inline. Use Download or Open Original below.',
        );
      });

    return () => {
      cancelled = true;
      void loadingTask.destroy();
    };
  }, [fileUrl, fileType]);

  useEffect(() => {
    if (!pdfDoc || fileType !== 'pdf') return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    let cancelled = false;
    let renderTask: pdfjsLib.RenderTask | null = null;

    pdfDoc
      .getPage(pageNumber)
      .then((page) => {
        if (cancelled) return;
        const containerWidth = containerRef.current?.clientWidth
          ? Math.max(280, containerRef.current.clientWidth - 24)
          : 720;
        const baseViewport = page.getViewport({ scale: 1 });
        const fitScale = Math.min(1.6, containerWidth / baseViewport.width);
        const finalScale = Math.max(0.5, fitScale * zoom);
        const viewport = page.getViewport({ scale: finalScale });

        const dpr = window.devicePixelRatio || 1;
        canvas.width = Math.floor(viewport.width * dpr);
        canvas.height = Math.floor(viewport.height * dpr);
        canvas.style.width = `${Math.floor(viewport.width)}px`;
        canvas.style.height = `${Math.floor(viewport.height)}px`;

        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        renderTask = page.render({
          canvasContext: ctx,
          viewport,
          canvas,
        });
        return renderTask.promise;
      })
      .catch((err) => {
        if (cancelled) return;
        if (err && String(err).includes('RenderingCancelledException')) return;
        setErrorMsg('Unable to render this PDF page.');
      });

    return () => {
      cancelled = true;
      if (renderTask) renderTask.cancel();
    };
  }, [pdfDoc, pageNumber, zoom, fileType]);

  const handleSearchInPdf = async () => {
    const q = searchQuery.trim().toLowerCase();
    if (!pdfDoc || !q) {
      setMatchingPages([]);
      return;
    }
    setSearching(true);
    try {
      const hits: number[] = [];
      for (let i = 1; i <= pdfDoc.numPages; i += 1) {
        const page = await pdfDoc.getPage(i);
        const content = await page.getTextContent();
        const text = content.items
          .map((item) => ('str' in item ? String(item.str) : ''))
          .join(' ')
          .toLowerCase();
        if (text.includes(q)) hits.push(i);
      }
      setMatchingPages(hits);
      if (hits.length > 0) {
        setPageNumber(hits[0]);
      }
    } finally {
      setSearching(false);
    }
  };

  const toggleFullscreen = async () => {
    const el = containerRef.current;
    if (!el) return;
    if (!document.fullscreenElement) {
      await el.requestFullscreen().catch(() => undefined);
    } else {
      await document.exitFullscreen().catch(() => undefined);
    }
  };

  return (
    <div
      ref={containerRef}
      className={`bg-white rounded-3xl border border-[#236CA9]/15 shadow-[0_6px_22px_rgba(35,108,169,0.08)] overflow-hidden flex flex-col ${
        isFullscreen ? 'fixed inset-0 z-50 rounded-none' : ''
      }`}
    >
      {/* Viewer Toolbar */}
      <div className="bg-gradient-to-r from-[#236CA9] to-[#4A9DE3] text-white px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="font-display text-[13.5px] font-bold truncate max-w-[220px] sm:max-w-[340px]">
            {title}
          </span>
          {fileType === 'pdf' && numPages > 0 && (
            <span className="px-2 py-0.5 rounded-full bg-white/20 text-[11px] font-bold tabular-nums shrink-0">
              Page {pageNumber} / {numPages}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {fileType === 'pdf' && (
            <>
              <button
                type="button"
                aria-label="Previous page"
                disabled={pageNumber <= 1}
                onClick={() => setPageNumber((p) => Math.max(1, p - 1))}
                className="h-8 w-8 rounded-lg bg-white/15 hover:bg-white/25 disabled:opacity-40 flex items-center justify-center"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                aria-label="Next page"
                disabled={pageNumber >= numPages}
                onClick={() => setPageNumber((p) => Math.min(numPages, p + 1))}
                className="h-8 w-8 rounded-lg bg-white/15 hover:bg-white/25 disabled:opacity-40 flex items-center justify-center"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </>
          )}

          <button
            type="button"
            aria-label="Zoom out"
            onClick={() => setZoom((z) => Math.max(0.6, Number((z - 0.15).toFixed(2))))}
            className="h-8 w-8 rounded-lg bg-white/15 hover:bg-white/25 flex items-center justify-center"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <span className="text-[11px] font-bold tabular-nums px-1">
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            aria-label="Zoom in"
            onClick={() => setZoom((z) => Math.min(2.4, Number((z + 0.15).toFixed(2))))}
            className="h-8 w-8 rounded-lg bg-white/15 hover:bg-white/25 flex items-center justify-center"
          >
            <ZoomIn className="w-4 h-4" />
          </button>

          {onToggleBookmark && (
            <button
              type="button"
              onClick={onToggleBookmark}
              className={`h-8 px-2.5 rounded-lg text-[11.5px] font-bold inline-flex items-center gap-1 transition-colors ${
                isBookmarked ? 'bg-[#DCFCE7] text-[#15803D]' : 'bg-white/15 hover:bg-white/25 text-white'
              }`}
            >
              <Bookmark className="w-3.5 h-3.5" fill={isBookmarked ? 'currentColor' : 'none'} />
              <span className="hidden sm:inline">{isBookmarked ? 'Saved' : 'Save'}</span>
            </button>
          )}

          {fileUrl && (
            <a
              href={fileUrl}
              download={fileName}
              target="_blank"
              rel="noreferrer"
              className="h-8 px-2.5 rounded-lg bg-white text-[#236CA9] hover:bg-[#EAF5FF] text-[11.5px] font-bold inline-flex items-center gap-1"
            >
              <Download className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Download</span>
            </a>
          )}

          <button
            type="button"
            aria-label={isFullscreen ? 'Exit full screen' : 'Full screen'}
            onClick={() => void toggleFullscreen()}
            className="h-8 w-8 rounded-lg bg-white/15 hover:bg-white/25 flex items-center justify-center"
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Search inside PDF bar */}
      {fileType === 'pdf' && pdfDoc && (
        <div className="bg-[#EAF5FF]/60 border-b border-[#236CA9]/10 px-3.5 py-2 flex flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[180px]">
            <Search className="w-3.5 h-3.5 text-[#236CA9] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') void handleSearchInPdf();
              }}
              placeholder="Search inside PDF text layer..."
              className="w-full h-8 rounded-xl bg-white border border-[#236CA9]/15 pl-8 pr-3 text-[12px] text-[#202A35] outline-none focus:border-[#4A9DE3]"
            />
          </div>
          <button
            type="button"
            disabled={searching}
            onClick={() => void handleSearchInPdf()}
            className="h-8 px-3 rounded-xl bg-[#236CA9] text-white text-[11.5px] font-bold"
          >
            {searching ? 'Searching...' : 'Find'}
          </button>
          {matchingPages.length > 0 && (
            <div className="flex flex-wrap items-center gap-1 text-[11px]">
              <span className="text-[#236CA9] font-bold">Hits:</span>
              {matchingPages.map((pg) => (
                <button
                  key={pg}
                  type="button"
                  onClick={() => setPageNumber(pg)}
                  className={`px-2 py-0.5 rounded-md font-bold tabular-nums ${
                    pg === pageNumber
                      ? 'bg-[#236CA9] text-white'
                      : 'bg-white text-[#236CA9] border border-[#236CA9]/20'
                  }`}
                >
                  p.{pg}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Document Viewport */}
      <div className="flex-1 bg-[#EFF4F9] p-3 sm:p-4 overflow-auto min-h-[380px] max-h-[75vh] flex flex-col items-center justify-start">
        {!fileUrl ? (
          <div className="my-auto text-center max-w-[360px] p-5 bg-white rounded-2xl border border-[#236CA9]/15">
            <AlertTriangle className="w-7 h-7 text-[#E9A23B] mx-auto mb-2" />
            <p className="font-display text-[14px] font-bold text-[#202A35]">
              Original Document URL Not Attached
            </p>
            <p className="text-[12px] text-[#778391] mt-1">
              Review the extracted questions &amp; OCR transcript below, or ask an admin to re-upload the original file.
            </p>
          </div>
        ) : loading ? (
          <div className="my-auto flex flex-col items-center gap-2 py-12">
            <div className="w-8 h-8 rounded-full border-3 border-[#4A9DE3] border-t-transparent animate-spin" />
            <p className="text-[12.5px] font-semibold text-[#236CA9]">
              Loading {fileType === 'pdf' ? 'PDF document' : 'image paper'}...
            </p>
          </div>
        ) : errorMsg ? (
          <div className="my-auto text-center max-w-[380px] p-5 bg-white rounded-2xl border border-[#DC3545]/20 space-y-2.5">
            <AlertTriangle className="w-7 h-7 text-[#DC3545] mx-auto" />
            <p className="font-display text-[14px] font-bold text-[#202A35]">
              Inline Preview Blocked or Unavailable
            </p>
            <p className="text-[12px] text-[#778391] break-words">{errorMsg}</p>
            <a
              href={fileUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 h-9 px-4 rounded-full bg-[#236CA9] text-white text-[12px] font-bold"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>Open File in New Tab</span>
            </a>
          </div>
        ) : fileType === 'image' ? (
          <img
            src={fileUrl}
            alt={title}
            style={{ width: `${Math.round(zoom * 85)}%`, maxWidth: 'none' }}
            className="rounded-xl shadow-md bg-white object-contain"
          />
        ) : (
          <canvas
            ref={canvasRef}
            className="rounded-xl shadow-md bg-white max-w-full"
          />
        )}
      </div>
    </div>
  );
}
