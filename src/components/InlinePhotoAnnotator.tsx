import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  ArrowUpRight,
  Check,
  Hand,
  Highlighter,
  Pencil,
  Redo2,
  RotateCcw,
  Save,
  Square,
  StickyNote,
  Trash2,
  Type as TypeIcon,
  Undo2,
} from 'lucide-react';
import { VisualResult } from '../services/imageSearchService';
import { SavedStudyCard } from '../utils/studyDeckStorage';
import {
  ANNOTATION_COLORS,
  ANNOTATION_SIZES,
  AnnotationItem,
  AnnotationTool,
  CanvasPoint,
  buildCandidateProxySources,
  clampAnnotationZoom,
  computeBackingCanvasDims,
  computeFittedCanvasSize,
  computeTextOverlayPosition,
  computeWheelZoom,
  drawAnnotation,
} from '../utils/annotationCanvas';

interface InlinePhotoAnnotatorProps {
  image: VisualResult;
  query: string;
  zoom: number;
  onZoomChange: (zoom: number) => void;
  existingChapters: string[];
  defaultChapter: string;
  onChapterChange: (chapter: string) => void;
  onSaveCard: (card: SavedStudyCard) => Promise<void>;
}

const TOOLS: { id: AnnotationTool; label: string; icon: typeof Pencil }[] = [
  { id: 'pen', label: 'Pen', icon: Pencil },
  { id: 'highlighter', label: 'Highlighter', icon: Highlighter },
  { id: 'arrow', label: 'Arrow', icon: ArrowUpRight },
  { id: 'rect', label: 'Box', icon: Square },
  { id: 'text', label: 'Text', icon: TypeIcon },
  { id: 'pan', label: 'Pan (Move)', icon: Hand },
];

export const InlinePhotoAnnotator: React.FC<InlinePhotoAnnotatorProps> = ({
  image,
  query,
  zoom,
  onZoomChange,
  existingChapters,
  defaultChapter,
  onChapterChange,
  onSaveCard,
}) => {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const loadedImgRef = useRef<HTMLImageElement | null>(null);
  const textInputRef = useRef<HTMLInputElement | null>(null);
  // Preserve unsaved annotations per image id while switching thumbnails in the same session
  const draftMapRef = useRef<Map<string, AnnotationItem[]>>(new Map());
  const zoomRef = useRef(zoom);
  zoomRef.current = zoom;

  // Pending scroll anchor so wheel zooming stays locked under the pointer
  const pendingScrollAnchorRef = useRef<{
    normX: number;
    normY: number;
    pointerX: number;
    pointerY: number;
  } | null>(null);

  const panStateRef = useRef<{
    active: boolean;
    startX: number;
    startY: number;
    startScrollLeft: number;
    startScrollTop: number;
  }>({ active: false, startX: 0, startY: 0, startScrollLeft: 0, startScrollTop: 0 });

  const [tool, setTool] = useState<AnnotationTool>('pen');
  const [color, setColor] = useState('#EF4444');
  const [size, setSize] = useState(6);
  const [isSpaceHeld, setIsSpaceHeld] = useState(false);
  const [isPanning, setIsPanning] = useState(false);

  const [items, setItems] = useState<AnnotationItem[]>([]);
  const [redoStack, setRedoStack] = useState<AnnotationItem[]>([]);
  const [draftItem, setDraftItem] = useState<AnnotationItem | null>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [textDraft, setTextDraft] = useState<{ x: number; y: number; value: string } | null>(null);

  useEffect(() => {
    if (!textDraft) return;
    const raf = window.requestAnimationFrame(() => {
      textInputRef.current?.focus();
    });
    return () => window.cancelAnimationFrame(raf);
  }, [textDraft?.x, textDraft?.y]);

  const [isLoadingImg, setIsLoadingImg] = useState(true);
  const [imgError, setImgError] = useState<string | null>(null);
  const [canvasDims, setCanvasDims] = useState<{ width: number; height: number }>({
    width: 1400,
    height: 933,
  });
  const [stageSize, setStageSize] = useState<{ width: number; height: number }>({
    width: 720,
    height: 520,
  });

  const [chapter, setChapter] = useState(defaultChapter || 'Chapter 1');
  const [note, setNote] = useState('');
  const [showNoteBox, setShowNoteBox] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);

  // Measure the available stage container so the canvas always fills the full stage at 100%
  useLayoutEffect(() => {
    const el = stageRef.current;
    if (!el) return;

    const updateSize = () => {
      const style = window.getComputedStyle(el);
      const padX = (parseFloat(style.paddingLeft) || 0) + (parseFloat(style.paddingRight) || 0);
      const padY = (parseFloat(style.paddingTop) || 0) + (parseFloat(style.paddingBottom) || 0);
      const nextW = Math.max(160, Math.floor(el.clientWidth - padX));
      const nextH = Math.max(160, Math.floor(el.clientHeight - padY));
      setStageSize((prev) => (prev.width === nextW && prev.height === nextH ? prev : { width: nextW, height: nextH }));
    };

    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Track Spacebar hold for temporary panning while zoomed in (capture phase prevents Space voice trigger while zoomed)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) {
        return;
      }
      if (e.code === 'Space' && zoomRef.current > 1) {
        e.preventDefault();
        e.stopPropagation();
        setIsSpaceHeld(true);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        setIsSpaceHeld(false);
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    window.addEventListener('keyup', onKeyUp, true);
    return () => {
      window.removeEventListener('keydown', onKeyDown, true);
      window.removeEventListener('keyup', onKeyUp, true);
    };
  }, []);

  // Mouse-wheel scroll to zoom in/out smoothly toward pointer
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;

    const handleWheel = (e: WheelEvent) => {
      // Allow horizontal trackpad scroll when Shift is held while zoomed in
      if (e.shiftKey && zoomRef.current > 1) return;
      e.preventDefault();

      const nextZoom = computeWheelZoom(zoomRef.current, e.deltaY);
      if (nextZoom === zoomRef.current) return;

      const stageRect = stage.getBoundingClientRect();
      const canvas = canvasRef.current;
      if (canvas) {
        const canvasRect = canvas.getBoundingClientRect();
        const normX = Math.min(1, Math.max(0, (e.clientX - canvasRect.left) / Math.max(1, canvasRect.width)));
        const normY = Math.min(1, Math.max(0, (e.clientY - canvasRect.top) / Math.max(1, canvasRect.height)));
        pendingScrollAnchorRef.current = {
          normX,
          normY,
          pointerX: e.clientX - stageRect.left,
          pointerY: e.clientY - stageRect.top,
        };
      }

      onZoomChange(nextZoom);
    };

    stage.addEventListener('wheel', handleWheel, { passive: false });
    return () => stage.removeEventListener('wheel', handleWheel);
  }, [onZoomChange]);

  // Keep chapter synced when default changes externally
  useEffect(() => {
    if (defaultChapter) setChapter(defaultChapter);
  }, [defaultChapter]);

  // Restore any draft strokes for this image when switching photos
  useEffect(() => {
    const savedDraft = draftMapRef.current.get(image.id) || [];
    setItems(savedDraft);
    setRedoStack([]);
    setDraftItem(null);
    setTextDraft(null);
    setSavedSuccess(false);
  }, [image.id]);

  // Keep draft map updated
  useEffect(() => {
    draftMapRef.current.set(image.id, items);
  }, [image.id, items]);

  // Load un-tainted image via proxy so canvas export never throws CORS taint errors
  useEffect(() => {
    let cancelled = false;
    setIsLoadingImg(true);
    setImgError(null);
    loadedImgRef.current = null;

    const candidateSources = buildCandidateProxySources(image.url, image.thumbnailUrl);

    const tryLoad = (idx: number) => {
      if (cancelled) return;
      if (idx >= candidateSources.length) {
        setIsLoadingImg(false);
        setImgError('Could not prepare this photo for drawing. Try the next photo below.');
        return;
      }

      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        if (cancelled) return;
        const dims = computeBackingCanvasDims(img.naturalWidth || 1000, img.naturalHeight || 700);
        loadedImgRef.current = img;
        setCanvasDims(dims);
        setIsLoadingImg(false);
      };
      img.onerror = () => {
        if (!cancelled) tryLoad(idx + 1);
      };
      img.src = candidateSources[idx];
    };

    tryLoad(0);
    return () => {
      cancelled = true;
    };
  }, [image.url, image.thumbnailUrl]);

  const redrawCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    const img = loadedImgRef.current;
    if (!canvas || !img) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

    for (const item of items) {
      drawAnnotation(ctx, item);
    }
    if (draftItem) {
      drawAnnotation(ctx, draftItem);
    }
  }, [items, draftItem]);

  const displaySize = computeFittedCanvasSize(
    canvasDims.width,
    canvasDims.height,
    stageSize.width,
    stageSize.height,
    zoom
  );

  // Paint synchronously before browser frame AND maintain pointer scroll anchor on wheel zoom
  useLayoutEffect(() => {
    if (!isLoadingImg) {
      redrawCanvas();
    }

    const anchor = pendingScrollAnchorRef.current;
    const stage = stageRef.current;
    const canvas = canvasRef.current;
    if (anchor && stage && canvas) {
      pendingScrollAnchorRef.current = null;
      if (zoom <= 1) {
        stage.scrollLeft = 0;
        stage.scrollTop = 0;
      } else {
        const canvasOffsetLeft = canvas.offsetLeft;
        const canvasOffsetTop = canvas.offsetTop;
        const targetX = canvasOffsetLeft + anchor.normX * displaySize.width - anchor.pointerX;
        const targetY = canvasOffsetTop + anchor.normY * displaySize.height - anchor.pointerY;
        stage.scrollLeft = Math.max(0, targetX);
        stage.scrollTop = Math.max(0, targetY);
      }
    }
  }, [isLoadingImg, canvasDims, redrawCanvas, zoom, displaySize.width, displaySize.height]);

  const getCanvasPoint = (e: React.PointerEvent<HTMLCanvasElement>): CanvasPoint => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  };

  const shouldPan = tool === 'pan' || isSpaceHeld;

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (isLoadingImg || imgError) return;

    // Pan with Hand tool, Space+drag, or middle mouse button
    if (shouldPan || e.button === 1) {
      const stage = stageRef.current;
      if (!stage) return;
      e.preventDefault();
      e.currentTarget.setPointerCapture(e.pointerId);
      panStateRef.current = {
        active: true,
        startX: e.clientX,
        startY: e.clientY,
        startScrollLeft: stage.scrollLeft,
        startScrollTop: stage.scrollTop,
      };
      setIsPanning(true);
      return;
    }

    const pt = getCanvasPoint(e);

    if (tool === 'text') {
      e.preventDefault();
      if (textDraft && textDraft.value.trim()) {
        setItems((prev) => [
          ...prev,
          { type: 'text', color, size, x: textDraft.x, y: textDraft.y, text: textDraft.value.trim() },
        ]);
        setRedoStack([]);
        setSavedSuccess(false);
      }
      setTextDraft({ x: pt.x, y: pt.y, value: '' });
      return;
    }

    e.currentTarget.setPointerCapture(e.pointerId);
    setIsDrawing(true);

    if (tool === 'pen' || tool === 'highlighter') {
      setDraftItem({ type: tool, color, size, points: [pt] });
    } else if (tool === 'arrow' || tool === 'rect') {
      setDraftItem({ type: tool, color, size, start: pt, end: pt });
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (panStateRef.current.active) {
      const stage = stageRef.current;
      if (!stage) return;
      const dx = e.clientX - panStateRef.current.startX;
      const dy = e.clientY - panStateRef.current.startY;
      stage.scrollLeft = panStateRef.current.startScrollLeft - dx;
      stage.scrollTop = panStateRef.current.startScrollTop - dy;
      return;
    }

    if (!isDrawing || !draftItem) return;
    const pt = getCanvasPoint(e);

    if (draftItem.type === 'pen' || draftItem.type === 'highlighter') {
      setDraftItem({
        ...draftItem,
        points: [...draftItem.points, pt],
      });
    } else if (draftItem.type === 'arrow' || draftItem.type === 'rect') {
      setDraftItem({
        ...draftItem,
        end: pt,
      });
    }
  };

  const finishStroke = () => {
    if (panStateRef.current.active) {
      panStateRef.current.active = false;
      setIsPanning(false);
      return;
    }

    if (!isDrawing || !draftItem) {
      setIsDrawing(false);
      return;
    }
    setItems((prev) => [...prev, draftItem]);
    setRedoStack([]);
    setDraftItem(null);
    setIsDrawing(false);
    setSavedSuccess(false);
  };

  const commitTextDraft = () => {
    if (!textDraft) return;
    const trimmed = textDraft.value.trim();
    if (trimmed) {
      setItems((prev) => [
        ...prev,
        { type: 'text', color, size, x: textDraft.x, y: textDraft.y, text: trimmed },
      ]);
      setRedoStack([]);
      setSavedSuccess(false);
    }
    setTextDraft(null);
  };

  const handleUndo = () => {
    setItems((prev) => {
      if (prev.length === 0) return prev;
      const last = prev[prev.length - 1];
      setRedoStack((r) => [...r, last]);
      return prev.slice(0, -1);
    });
  };

  const handleRedo = () => {
    setRedoStack((prev) => {
      if (prev.length === 0) return prev;
      const last = prev[prev.length - 1];
      setItems((it) => [...it, last]);
      return prev.slice(0, -1);
    });
  };

  const handleClear = () => {
    setItems([]);
    setRedoStack([]);
    setDraftItem(null);
    setTextDraft(null);
    setSavedSuccess(false);
  };

  const handleQuickSave = async () => {
    const canvas = canvasRef.current;
    if (!canvas || isLoadingImg || imgError) return;
    setIsSaving(true);

    try {
      redrawCanvas();
      const dataUrl = canvas.toDataURL('image/jpeg', 0.92);
      const cleanChapter = chapter.trim() || 'Chapter 1';
      onChapterChange(cleanChapter);

      const card: SavedStudyCard = {
        id: `card-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        chapter: cleanChapter,
        title: image.cleanTitle || query || 'Annotated Diagram',
        query: query || image.cleanTitle,
        note: note.trim(),
        source: image.source || '',
        sourceUrl: image.sourceUrl || image.url,
        originalImageUrl: image.url,
        annotatedDataUrl: dataUrl,
        createdAt: Date.now(),
        order: Date.now(),
      };

      await onSaveCard(card);
      setSavedSuccess(true);
      setTimeout(() => setSavedSuccess(false), 2600);
    } finally {
      setIsSaving(false);
    }
  };

  const safeZoom = clampAnnotationZoom(zoom);

  return (
    <div data-testid="inline-photo-annotator" className="flex-1 flex flex-col min-h-0 bg-[#111318]">
      {/* Compact single-row Inline Drawing Toolbar (matches Refine bar height/padding for zero jump) */}
      <div className="min-h-[44px] px-4 py-1.5 border-b border-white/[0.07] bg-[#101217] flex items-center justify-between gap-2 overflow-x-auto shrink-0">
        <div className="flex items-center gap-1.5 shrink-0">
          {/* Drawing + Pan tools */}
          <div className="flex items-center gap-0.5 bg-[#161922] border border-white/[0.08] rounded-lg p-0.5">
            {TOOLS.map((t) => {
              const Icon = t.icon;
              const active = tool === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    setTool(t.id);
                    setTextDraft(null);
                  }}
                  aria-label={t.label}
                  aria-pressed={active}
                  title={t.label}
                  className={`p-1.5 rounded-md transition-colors cursor-pointer ${
                    active ? 'bg-[#3B82F6] text-white' : 'text-[#9BA1AE] hover:text-white'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                </button>
              );
            })}
          </div>

          {/* Compact color dots */}
          <div className="flex items-center gap-1 bg-[#161922] border border-white/[0.08] rounded-lg px-2 py-1">
            {ANNOTATION_COLORS.map((c) => {
              const active = color === c.hex;
              return (
                <button
                  key={c.hex}
                  type="button"
                  onClick={() => setColor(c.hex)}
                  aria-label={`Ink color ${c.label}`}
                  aria-pressed={active}
                  title={c.label}
                  className={`w-4 h-4 rounded-full border transition-transform cursor-pointer ${
                    active ? 'scale-115 ring-2 ring-[#3B82F6] border-white' : 'border-white/25 hover:scale-105'
                  }`}
                  style={{ backgroundColor: c.hex }}
                />
              );
            })}
          </div>

          {/* Stroke sizes */}
          <div className="flex items-center gap-0.5 bg-[#161922] border border-white/[0.08] rounded-lg p-0.5">
            {ANNOTATION_SIZES.map((s) => (
              <button
                key={s.label}
                type="button"
                onClick={() => setSize(s.value)}
                aria-label={`Stroke ${s.label}`}
                aria-pressed={size === s.value}
                className={`px-1.5 py-1 rounded text-[11px] font-mono transition-colors cursor-pointer ${
                  size === s.value ? 'bg-[#262B38] text-white' : 'text-[#8E95A5] hover:text-white'
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>

          {/* Undo / Redo / Clear */}
          <div className="flex items-center gap-0.5 bg-[#161922] border border-white/[0.08] rounded-lg p-0.5">
            <button
              type="button"
              onClick={handleUndo}
              disabled={items.length === 0}
              aria-label="Undo inline drawing"
              title="Undo"
              className="p-1.5 text-[#C8CDD8] hover:text-white disabled:opacity-35 cursor-pointer"
            >
              <Undo2 className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={handleRedo}
              disabled={redoStack.length === 0}
              aria-label="Redo inline drawing"
              title="Redo"
              className="p-1.5 text-[#C8CDD8] hover:text-white disabled:opacity-35 cursor-pointer"
            >
              <Redo2 className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={handleClear}
              disabled={items.length === 0}
              aria-label="Clear inline drawings"
              title="Clear drawings"
              className="p-1.5 text-[#C8CDD8] hover:text-rose-300 disabled:opacity-35 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Inline Chapter + Note + Save */}
        <div className="flex items-center gap-1.5 shrink-0">
          <input
            type="text"
            list="inline-chapter-suggestions"
            value={chapter}
            onChange={(e) => setChapter(e.target.value)}
            aria-label="Chapter name"
            placeholder="Chapter 1"
            className="w-24 sm:w-28 rounded-lg bg-[#0B0D12] border border-white/[0.1] px-2.5 py-1 text-xs text-white placeholder-[#6D7483] outline-none focus:border-[#3B82F6]"
          />
          <datalist id="inline-chapter-suggestions">
            {existingChapters.map((ch) => (
              <option key={ch} value={ch} />
            ))}
          </datalist>

          <button
            type="button"
            onClick={() => setShowNoteBox((v) => !v)}
            aria-label="Toggle quick study note"
            aria-expanded={showNoteBox}
            title="Add study note for PDF"
            className={`p-1.5 rounded-lg border transition-colors cursor-pointer ${
              showNoteBox || note.trim()
                ? 'bg-[#3B82F6]/20 border-[#3B82F6]/50 text-[#93C5FD]'
                : 'bg-[#161922] border-white/[0.08] text-[#9BA1AE] hover:text-white'
            }`}
          >
            <StickyNote className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={handleQuickSave}
            disabled={isLoadingImg || Boolean(imgError) || isSaving}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium text-white transition-colors whitespace-nowrap cursor-pointer disabled:opacity-45 ${
              savedSuccess ? 'bg-emerald-600' : 'bg-[#3B82F6] hover:bg-[#2563EB]'
            }`}
          >
            {savedSuccess ? <Check className="w-3.5 h-3.5" /> : <Save className="w-3.5 h-3.5" />}
            <span>{savedSuccess ? 'Saved' : isSaving ? 'Saving…' : 'Save'}</span>
          </button>
        </div>
      </div>

      {/* Optional compact note drawer */}
      {showNoteBox && (
        <div className="px-4 py-2 border-b border-white/[0.07] bg-[#0F1117] flex items-center gap-2 shrink-0">
          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Add a quick note or formula for this diagram (included in chapter PDF)…"
            aria-label="Inline study note"
            className="flex-1 rounded-lg bg-[#161922] border border-white/[0.1] px-3 py-1.5 text-xs text-white placeholder-[#6D7483] outline-none focus:border-[#3B82F6]"
          />
          <button
            type="button"
            onClick={() => setShowNoteBox(false)}
            className="px-2.5 py-1.5 rounded-lg bg-[#1B1E26] text-xs text-[#C8CDD8] hover:text-white cursor-pointer"
          >
            Done
          </button>
        </div>
      )}

      {/* Full-Size Scrollable & Wheel-Zoomable Drawing Canvas Stage */}
      <div className="relative flex-1 min-h-0 bg-[#111318] select-none">
        <div
          ref={stageRef}
          data-testid="inline-annotation-stage"
          className={`w-full h-full p-3 sm:p-5 flex ${
            safeZoom > 1 ? 'overflow-auto items-start justify-start' : 'overflow-hidden items-center justify-center'
          }`}
        >
          {isLoadingImg ? (
            <div className="relative w-full h-full flex items-center justify-center">
              <img
                src={image.url || image.thumbnailUrl}
                alt={image.cleanTitle}
                referrerPolicy="no-referrer"
                className="w-full h-full object-contain rounded-lg"
              />
              <span className="absolute bottom-3 right-3 px-2.5 py-1 rounded-md bg-black/75 border border-white/10 text-[11px] text-[#D5DAE4]">
                Preparing pen…
              </span>
            </div>
          ) : imgError ? (
            <div className="m-auto text-center space-y-2 p-6 max-w-sm">
              <p className="text-sm text-rose-300">{imgError}</p>
            </div>
          ) : (
            <div
              className="relative m-auto shrink-0"
              style={{ width: `${displaySize.width}px`, height: `${displaySize.height}px` }}
            >
              <canvas
                ref={canvasRef}
                width={canvasDims.width}
                height={canvasDims.height}
                data-testid="inline-annotation-canvas"
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={finishStroke}
                onPointerCancel={finishStroke}
                style={{ width: `${displaySize.width}px`, height: `${displaySize.height}px` }}
                className={`block rounded-lg shadow-lg touch-none bg-[#14161B] ${
                  shouldPan
                    ? isPanning
                      ? 'cursor-grabbing'
                      : 'cursor-grab'
                    : tool === 'text'
                    ? 'cursor-text'
                    : 'cursor-crosshair'
                }`}
              />

              {textDraft && (() => {
                const pos = computeTextOverlayPosition(
                  textDraft.x,
                  textDraft.y,
                  canvasDims.width,
                  canvasDims.height,
                  displaySize.width,
                  displaySize.height,
                  216,
                  38
                );
                return (
                  <>
                    <span
                      aria-hidden="true"
                      className="absolute z-10 w-2.5 h-2.5 -ml-1.5 -mt-1.5 rounded-full bg-[#3B82F6] ring-2 ring-white pointer-events-none"
                      style={{ left: `${pos.anchorX}px`, top: `${pos.anchorY}px` }}
                    />
                    <div
                      data-testid="inline-text-input-overlay"
                      className="absolute z-20 flex items-center gap-1 bg-[#14161B]/95 border border-[#3B82F6] rounded-lg p-1.5 shadow-xl backdrop-blur-sm"
                      style={{ left: `${pos.left}px`, top: `${pos.top}px` }}
                    >
                      <input
                        ref={textInputRef}
                        type="text"
                        autoFocus
                        value={textDraft.value}
                        onChange={(e) => setTextDraft({ ...textDraft, value: e.target.value })}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            commitTextDraft();
                          } else if (e.key === 'Escape') {
                            setTextDraft(null);
                          }
                        }}
                        placeholder="Type label…"
                        aria-label="Inline annotation label text"
                        className="bg-transparent text-xs text-white px-2 py-0.5 outline-none w-36"
                      />
                      <button
                        type="button"
                        onClick={commitTextDraft}
                        className="px-2 py-0.5 rounded bg-[#3B82F6] text-white text-xs font-medium cursor-pointer"
                      >
                        Add
                      </button>
                    </div>
                  </>
                );
              })()}
            </div>
          )}
        </div>

        {/* Subtle zoom indicator & one-click reset when zoomed in */}
        {!isLoadingImg && !imgError && safeZoom > 1 && (
          <div className="absolute bottom-3 right-3 z-10 inline-flex items-center gap-2 px-2.5 py-1 rounded-lg bg-[#0E1015]/90 border border-white/15 text-[11px] text-[#D5DAE4] shadow-lg backdrop-blur-sm">
            <span className="font-mono tabular-nums text-white">{Math.round(safeZoom * 100)}%</span>
            <span className="text-[#8E95A5] hidden sm:inline">Scroll to zoom · Hand/Space to pan</span>
            <button
              type="button"
              onClick={() => onZoomChange(1)}
              aria-label="Reset zoom to 100%"
              className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Reset</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
