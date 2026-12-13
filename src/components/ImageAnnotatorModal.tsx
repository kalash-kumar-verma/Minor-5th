import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  ArrowUpRight,
  Check,
  Download,
  Hand,
  Highlighter,
  Loader2,
  Minimize2,
  Pencil,
  Redo2,
  RotateCcw,
  Save,
  Square,
  Trash2,
  Type as TypeIcon,
  Undo2,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { SavedStudyCard } from '../utils/studyDeckStorage';
import {
  ANNOTATION_ZOOM_STEP,
  AnnotationTool,
  MAX_ANNOTATION_ZOOM,
  MIN_ANNOTATION_ZOOM,
  clampAnnotationZoom,
  computeBackingCanvasDims,
  computeFittedCanvasSize,
  computeTextOverlayPosition,
  computeWheelZoom,
} from '../utils/annotationCanvas';

export type { AnnotationTool };

interface Point {
  x: number;
  y: number;
}

type AnnotationItem =
  | {
      type: 'pen' | 'highlighter';
      color: string;
      size: number;
      points: Point[];
    }
  | {
      type: 'arrow' | 'rect';
      color: string;
      size: number;
      start: Point;
      end: Point;
    }
  | {
      type: 'text';
      color: string;
      size: number;
      x: number;
      y: number;
      text: string;
    };

export interface AnnotatorTarget {
  id?: string;
  title: string;
  query: string;
  url: string;
  thumbnailUrl?: string;
  source?: string;
  sourceUrl?: string;
  existingCard?: SavedStudyCard;
}

interface ImageAnnotatorModalProps {
  target: AnnotatorTarget | null;
  existingChapters: string[];
  defaultChapter: string;
  onClose: () => void;
  onSwitchToInline?: () => void;
  onSaveCard: (card: SavedStudyCard) => Promise<void>;
}

const COLORS = [
  { hex: '#EF4444', label: 'Red' },
  { hex: '#FACC15', label: 'Yellow' },
  { hex: '#38BDF8', label: 'Blue' },
  { hex: '#22C55E', label: 'Green' },
  { hex: '#FFFFFF', label: 'White' },
  { hex: '#111827', label: 'Black' },
];

const SIZES = [
  { value: 3, label: 'S' },
  { value: 6, label: 'M' },
  { value: 11, label: 'L' },
];

const TOOLS: { id: AnnotationTool; label: string; icon: typeof Pencil }[] = [
  { id: 'pen', label: 'Pen', icon: Pencil },
  { id: 'highlighter', label: 'Highlighter', icon: Highlighter },
  { id: 'arrow', label: 'Arrow', icon: ArrowUpRight },
  { id: 'rect', label: 'Box', icon: Square },
  { id: 'text', label: 'Text', icon: TypeIcon },
  { id: 'pan', label: 'Pan', icon: Hand },
];

function drawAnnotation(ctx: CanvasRenderingContext2D, item: AnnotationItem) {
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (item.type === 'pen' || item.type === 'highlighter') {
    if (item.points.length < 2) {
      ctx.restore();
      return;
    }
    ctx.strokeStyle = item.color;
    ctx.lineWidth = item.type === 'highlighter' ? item.size * 3.4 : item.size;
    ctx.globalAlpha = item.type === 'highlighter' ? 0.36 : 1;
    ctx.beginPath();
    ctx.moveTo(item.points[0].x, item.points[0].y);
    for (let i = 1; i < item.points.length; i++) {
      ctx.lineTo(item.points[i].x, item.points[i].y);
    }
    ctx.stroke();
  } else if (item.type === 'rect') {
    ctx.strokeStyle = item.color;
    ctx.lineWidth = item.size;
    const x = Math.min(item.start.x, item.end.x);
    const y = Math.min(item.start.y, item.end.y);
    const w = Math.abs(item.end.x - item.start.x);
    const h = Math.abs(item.end.y - item.start.y);
    ctx.strokeRect(x, y, w, h);
  } else if (item.type === 'arrow') {
    ctx.strokeStyle = item.color;
    ctx.fillStyle = item.color;
    ctx.lineWidth = item.size;
    const dx = item.end.x - item.start.x;
    const dy = item.end.y - item.start.y;
    const angle = Math.atan2(dy, dx);
    const headLen = Math.max(14, item.size * 3.5);

    ctx.beginPath();
    ctx.moveTo(item.start.x, item.start.y);
    ctx.lineTo(item.end.x, item.end.y);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(item.end.x, item.end.y);
    ctx.lineTo(
      item.end.x - headLen * Math.cos(angle - Math.PI / 6),
      item.end.y - headLen * Math.sin(angle - Math.PI / 6)
    );
    ctx.lineTo(
      item.end.x - headLen * Math.cos(angle + Math.PI / 6),
      item.end.y - headLen * Math.sin(angle + Math.PI / 6)
    );
    ctx.closePath();
    ctx.fill();
  } else if (item.type === 'text') {
    const fontSize = Math.max(18, item.size * 3.8);
    ctx.font = `600 ${fontSize}px "Plus Jakarta Sans", system-ui, sans-serif`;
    ctx.textBaseline = 'top';
    const metrics = ctx.measureText(item.text);
    const padX = 10;
    const padY = 6;
    const boxW = metrics.width + padX * 2;
    const boxH = fontSize + padY * 2;

    // High-contrast translucent label pill behind text so labels remain legible on any photo
    ctx.fillStyle = item.color === '#111827' ? 'rgba(255,255,255,0.88)' : 'rgba(12,13,16,0.78)';
    ctx.beginPath();
    ctx.roundRect(item.x - padX, item.y - padY, boxW, boxH, 6);
    ctx.fill();

    ctx.fillStyle = item.color;
    ctx.fillText(item.text, item.x, item.y);
  }

  ctx.restore();
}

export const ImageAnnotatorModal: React.FC<ImageAnnotatorModalProps> = ({
  target,
  existingChapters,
  defaultChapter,
  onClose,
  onSwitchToInline,
  onSaveCard,
}) => {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const loadedImgRef = useRef<HTMLImageElement | null>(null);
  const textInputRef = useRef<HTMLInputElement | null>(null);

  const [tool, setTool] = useState<AnnotationTool>('pen');
  const [color, setColor] = useState('#EF4444');
  const [size, setSize] = useState(6);
  const [zoom, setZoom] = useState(1);
  const [isSpaceHeld, setIsSpaceHeld] = useState(false);
  const [isPanning, setIsPanning] = useState(false);

  const zoomRef = useRef(zoom);
  zoomRef.current = zoom;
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

  const [items, setItems] = useState<AnnotationItem[]>([]);
  const [redoStack, setRedoStack] = useState<AnnotationItem[]>([]);
  const [draftItem, setDraftItem] = useState<AnnotationItem | null>(null);
  const [isDrawing, setIsDrawing] = useState(false);

  // Floating text input placement
  const [textDraft, setTextDraft] = useState<{ x: number; y: number; value: string } | null>(null);

  useEffect(() => {
    if (!textDraft) return;
    const raf = window.requestAnimationFrame(() => {
      textInputRef.current?.focus();
    });
    return () => window.cancelAnimationFrame(raf);
  }, [textDraft?.x, textDraft?.y]);

  // Image loading & form metadata
  const [isLoadingImg, setIsLoadingImg] = useState(true);
  const [imgError, setImgError] = useState<string | null>(null);
  const [canvasDims, setCanvasDims] = useState<{ width: number; height: number }>({
    width: 1400,
    height: 933,
  });
  const [stageSize, setStageSize] = useState<{ width: number; height: number }>({
    width: 960,
    height: 720,
  });

  const [chapter, setChapter] = useState(defaultChapter || 'Chapter 1');
  const [title, setTitle] = useState('');
  const [note, setNote] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);

  // Initialize form metadata whenever target changes
  useEffect(() => {
    if (!target) return;
    setItems([]);
    setRedoStack([]);
    setDraftItem(null);
    setTextDraft(null);
    setSavedSuccess(false);
    setZoom(1);
    setTitle(target.existingCard?.title || target.title || target.query);
    setChapter(target.existingCard?.chapter || defaultChapter || 'Chapter 1');
    setNote(target.existingCard?.note || '');
  }, [target, defaultChapter]);

  // Measure full-screen canvas stage so diagram fills the viewport cleanly at 100%
  useLayoutEffect(() => {
    if (!target) return;
    const el = stageRef.current;
    if (!el) return;

    const updateSize = () => {
      const style = window.getComputedStyle(el);
      const padX = (parseFloat(style.paddingLeft) || 0) + (parseFloat(style.paddingRight) || 0);
      const padY = (parseFloat(style.paddingTop) || 0) + (parseFloat(style.paddingBottom) || 0);
      const nextW = Math.max(240, Math.floor(el.clientWidth - padX));
      const nextH = Math.max(240, Math.floor(el.clientHeight - padY));
      setStageSize((prev) => (prev.width === nextW && prev.height === nextH ? prev : { width: nextW, height: nextH }));
    };

    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(el);
    return () => ro.disconnect();
  }, [target]);

  // Smooth mouse-wheel zoom inside full-screen studio
  useEffect(() => {
    if (!target) return;
    const stage = stageRef.current;
    if (!stage) return;

    const handleWheel = (e: WheelEvent) => {
      if (e.shiftKey && zoomRef.current > 1) return;
      e.preventDefault();
      const nextZoom = computeWheelZoom(zoomRef.current, e.deltaY);
      if (nextZoom === zoomRef.current) return;

      const stageRect = stage.getBoundingClientRect();
      const canvas = canvasRef.current;
      if (canvas) {
        const canvasRect = canvas.getBoundingClientRect();
        pendingScrollAnchorRef.current = {
          normX: Math.min(1, Math.max(0, (e.clientX - canvasRect.left) / Math.max(1, canvasRect.width))),
          normY: Math.min(1, Math.max(0, (e.clientY - canvasRect.top) / Math.max(1, canvasRect.height))),
          pointerX: e.clientX - stageRect.left,
          pointerY: e.clientY - stageRect.top,
        };
      }
      setZoom(nextZoom);
    };

    stage.addEventListener('wheel', handleWheel, { passive: false });
    return () => stage.removeEventListener('wheel', handleWheel);
  }, [target]);

  // Load un-tainted image via proxy (or data URL if editing a saved card)
  useEffect(() => {
    if (!target) return;
    let cancelled = false;
    setIsLoadingImg(true);
    setImgError(null);
    loadedImgRef.current = null;

    const candidateSources: string[] = [];
    if (target.existingCard?.annotatedDataUrl) {
      candidateSources.push(target.existingCard.annotatedDataUrl);
    }
    if (target.url) {
      if (target.url.startsWith('data:')) {
        candidateSources.push(target.url);
      } else {
        candidateSources.push(`/api/image-proxy?url=${encodeURIComponent(target.url)}`);
      }
    }
    if (target.thumbnailUrl && target.thumbnailUrl !== target.url) {
      candidateSources.push(`/api/image-proxy?url=${encodeURIComponent(target.thumbnailUrl)}`);
    }

    const tryLoad = (idx: number) => {
      if (cancelled) return;
      if (idx >= candidateSources.length) {
        setIsLoadingImg(false);
        setImgError('Could not load this image for annotation. Try another photo from the deck.');
        return;
      }

      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        if (cancelled) return;
        const dims = computeBackingCanvasDims(img.naturalWidth || 1000, img.naturalHeight || 750);
        loadedImgRef.current = img;
        setCanvasDims(dims);
        setIsLoadingImg(false);
      };
      img.onerror = () => tryLoad(idx + 1);
      img.src = candidateSources[idx];
    };

    tryLoad(0);
    return () => {
      cancelled = true;
    };
  }, [target]);

  // Redraw canvas whenever image or annotations update
  const redrawCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    const img = loadedImgRef.current;
    if (!canvas || !img) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#0F1117';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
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

  useLayoutEffect(() => {
    redrawCanvas();

    const anchor = pendingScrollAnchorRef.current;
    const stage = stageRef.current;
    const canvas = canvasRef.current;
    if (anchor && stage && canvas) {
      pendingScrollAnchorRef.current = null;
      if (zoom <= 1) {
        stage.scrollLeft = 0;
        stage.scrollTop = 0;
      } else {
        const targetX = canvas.offsetLeft + anchor.normX * displaySize.width - anchor.pointerX;
        const targetY = canvas.offsetTop + anchor.normY * displaySize.height - anchor.pointerY;
        stage.scrollLeft = Math.max(0, targetX);
        stage.scrollTop = Math.max(0, targetY);
      }
    }
  }, [redrawCanvas, canvasDims, isLoadingImg, zoom, displaySize.width, displaySize.height]);

  // Keyboard shortcuts inside annotator (Esc to close, Ctrl+Z undo, Ctrl+Y redo)
  useEffect(() => {
    if (!target) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (textDraft) {
          setTextDraft(null);
        } else {
          onClose();
        }
        return;
      }
      const el = e.target as HTMLElement | null;
      if (el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA')) return;

      if (e.code === 'Space' && zoomRef.current > 1) {
        e.preventDefault();
        setIsSpaceHeld(true);
        return;
      }

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !e.shiftKey) {
        e.preventDefault();
        setItems((prev) => {
          if (prev.length === 0) return prev;
          const popped = prev[prev.length - 1];
          setRedoStack((r) => [...r, popped]);
          return prev.slice(0, -1);
        });
      } else if ((e.ctrlKey || e.metaKey) && (e.key.toLowerCase() === 'y' || (e.shiftKey && e.key.toLowerCase() === 'z'))) {
        e.preventDefault();
        setRedoStack((prev) => {
          if (prev.length === 0) return prev;
          const popped = prev[prev.length - 1];
          setItems((curr) => [...curr, popped]);
          return prev.slice(0, -1);
        });
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') setIsSpaceHeld(false);
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [target, textDraft, onClose]);

  const getCanvasPoint = (e: React.PointerEvent<HTMLCanvasElement>): Point => {
    const canvas = canvasRef.current!;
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
          {
            type: 'text',
            color,
            size,
            x: textDraft.x,
            y: textDraft.y,
            text: textDraft.value.trim(),
          },
        ]);
        setRedoStack([]);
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
      stage.scrollLeft = panStateRef.current.startScrollLeft - (e.clientX - panStateRef.current.startX);
      stage.scrollTop = panStateRef.current.startScrollTop - (e.clientY - panStateRef.current.startY);
      return;
    }

    if (!isDrawing || !draftItem) return;
    const pt = getCanvasPoint(e);

    if (draftItem.type === 'pen' || draftItem.type === 'highlighter') {
      setDraftItem({ ...draftItem, points: [...draftItem.points, pt] });
    } else if (draftItem.type === 'arrow' || draftItem.type === 'rect') {
      setDraftItem({ ...draftItem, end: pt });
    }
  };

  const handlePointerUp = () => {
    if (panStateRef.current.active) {
      panStateRef.current.active = false;
      setIsPanning(false);
      return;
    }
    if (!isDrawing) return;
    setIsDrawing(false);
    if (draftItem) {
      setItems((prev) => [...prev, draftItem]);
      setRedoStack([]);
      setDraftItem(null);
    }
  };

  const handleCommitText = (e: React.FormEvent) => {
    e.preventDefault();
    if (!textDraft || !textDraft.value.trim()) {
      setTextDraft(null);
      return;
    }
    setItems((prev) => [
      ...prev,
      {
        type: 'text',
        color,
        size,
        x: textDraft.x,
        y: textDraft.y,
        text: textDraft.value.trim(),
      },
    ]);
    setRedoStack([]);
    setTextDraft(null);
  };

  const handleUndo = () => {
    if (items.length === 0) return;
    const last = items[items.length - 1];
    setItems((prev) => prev.slice(0, -1));
    setRedoStack((prev) => [...prev, last]);
  };

  const handleRedo = () => {
    if (redoStack.length === 0) return;
    const last = redoStack[redoStack.length - 1];
    setRedoStack((prev) => prev.slice(0, -1));
    setItems((prev) => [...prev, last]);
  };

  const handleDownloadPng = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const link = document.createElement('a');
    link.download = `${(title || 'annotated-diagram').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  };

  const handleSave = async () => {
    if (!target || !canvasRef.current || isLoadingImg || imgError) return;
    setIsSaving(true);
    try {
      const dataUrl = canvasRef.current.toDataURL('image/jpeg', 0.92);
      const card: SavedStudyCard = {
        id: target.existingCard?.id || `card-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        chapter: chapter.trim() || 'Chapter 1',
        title: title.trim() || target.title || target.query,
        query: target.query,
        source: target.source,
        sourceUrl: target.sourceUrl,
        originalImageUrl: target.url,
        annotatedDataUrl: dataUrl,
        note: note.trim(),
        createdAt: target.existingCard?.createdAt || Date.now(),
        order: target.existingCard?.order ?? Date.now(),
      };
      await onSaveCard(card);
      setSavedSuccess(true);
      setTimeout(() => {
        onClose();
      }, 450);
    } catch (err) {
      console.error('Failed to save study card:', err);
      setImgError('Failed to save annotated image. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  if (!target) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Image annotation studio"
      className="fixed inset-0 z-50 flex flex-col bg-[#111318]/97 backdrop-blur-md modal-fade-in"
    >
      {/* Top Toolbar */}
      <div className="min-h-14 px-4 py-2 border-b border-white/[0.08] bg-[#111319] flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-2 flex-wrap">
          {/* Drawing Tool Switcher */}
          <div className="flex items-center gap-1 p-1 rounded-xl bg-[#0B0C10] border border-white/[0.08]">
            {TOOLS.map((t) => {
              const Icon = t.icon;
              const active = tool === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTool(t.id)}
                  aria-label={t.label}
                  aria-pressed={active}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-[#3B82F6] text-white'
                      : 'text-[#9BA1AE] hover:text-white hover:bg-white/[0.06]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span className="hidden md:inline">{t.label}</span>
                </button>
              );
            })}
          </div>

          {/* Color Swatches */}
          <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-[#0B0C10] border border-white/[0.08]">
            {COLORS.map((c) => (
              <button
                key={c.hex}
                type="button"
                onClick={() => setColor(c.hex)}
                aria-label={`Color ${c.label}`}
                aria-pressed={color === c.hex}
                className={`w-5 h-5 rounded-full transition-transform cursor-pointer border ${
                  color === c.hex
                    ? 'scale-115 ring-2 ring-white/80 border-white'
                    : 'border-white/25 hover:scale-105'
                }`}
                style={{ backgroundColor: c.hex }}
              />
            ))}
          </div>

          {/* Stroke Width */}
          <div className="flex items-center gap-1 p-1 rounded-xl bg-[#0B0C10] border border-white/[0.08]">
            {SIZES.map((s) => (
              <button
                key={s.value}
                type="button"
                onClick={() => setSize(s.value)}
                aria-label={`Stroke size ${s.label}`}
                aria-pressed={size === s.value}
                className={`px-2 py-1 rounded-md text-xs font-mono transition-colors cursor-pointer ${
                  size === s.value
                    ? 'bg-white/15 text-white'
                    : 'text-[#8E95A5] hover:text-white'
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>

          {/* Undo / Redo / Clear */}
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={handleUndo}
              disabled={items.length === 0}
              aria-label="Undo annotation"
              className="p-2 rounded-lg bg-[#181B23] border border-white/[0.08] text-[#C8CDD8] hover:text-white disabled:opacity-35 cursor-pointer"
            >
              <Undo2 className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={handleRedo}
              disabled={redoStack.length === 0}
              aria-label="Redo annotation"
              className="p-2 rounded-lg bg-[#181B23] border border-white/[0.08] text-[#C8CDD8] hover:text-white disabled:opacity-35 cursor-pointer"
            >
              <Redo2 className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                setItems([]);
                setRedoStack([]);
              }}
              disabled={items.length === 0}
              aria-label="Clear all drawings"
              className="p-2 rounded-lg bg-[#181B23] border border-white/[0.08] text-[#C8CDD8] hover:text-rose-300 disabled:opacity-35 cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
          {/* Zoom controls in full-screen studio */}
          <div className="flex items-center rounded-xl bg-[#0B0C10] border border-white/[0.08] p-0.5">
            <button
              type="button"
              disabled={zoom <= MIN_ANNOTATION_ZOOM}
              onClick={() => setZoom((z) => clampAnnotationZoom(z - ANNOTATION_ZOOM_STEP))}
              aria-label="Zoom out studio canvas"
              className="p-1.5 text-[#9BA1AE] hover:text-white disabled:opacity-35 cursor-pointer"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setZoom(1)}
              aria-label="Reset studio zoom"
              title="Reset zoom to 100% (or scroll wheel on canvas)"
              className="text-xs font-mono tabular-nums text-[#D5DAE4] hover:text-white px-1.5 min-w-[44px] text-center cursor-pointer"
            >
              {Math.round(zoom * 100)}%
            </button>
            <button
              type="button"
              disabled={zoom >= MAX_ANNOTATION_ZOOM}
              onClick={() => setZoom((z) => clampAnnotationZoom(z + ANNOTATION_ZOOM_STEP))}
              aria-label="Zoom in studio canvas"
              className="p-1.5 text-[#9BA1AE] hover:text-white disabled:opacity-35 cursor-pointer"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {onSwitchToInline && !target.existingCard && (
            <button
              type="button"
              onClick={onSwitchToInline}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#181B23] hover:bg-[#222631] border border-white/[0.1] text-xs font-medium text-[#D5DAE4] hover:text-white whitespace-nowrap cursor-pointer"
            >
              <Minimize2 className="w-3.5 h-3.5" />
              <span>Inline View</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleDownloadPng}
            disabled={isLoadingImg || Boolean(imgError)}
            className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#181B23] hover:bg-[#222631] border border-white/[0.1] text-xs font-medium text-[#D5DAE4] disabled:opacity-40 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>PNG</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close annotation studio"
            className="p-2 rounded-lg bg-[#181B23] hover:bg-rose-500/20 border border-white/[0.1] text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Main Split: Drawing Canvas + Save Details Panel */}
      <div className="flex-1 min-h-0 flex flex-col lg:flex-row overflow-hidden">
        {/* Canvas Area */}
        <div className="flex-1 min-h-0 relative bg-[#111318] select-none">
          <div
            ref={stageRef}
            className={`w-full h-full p-4 flex ${
              zoom > 1 ? 'overflow-auto items-start justify-start' : 'overflow-hidden items-center justify-center'
            }`}
          >
            {isLoadingImg ? (
              <div className="relative w-full h-full flex items-center justify-center">
                {(target.existingCard?.annotatedDataUrl || target.url || target.thumbnailUrl) && (
                  <img
                    src={target.existingCard?.annotatedDataUrl || target.url || target.thumbnailUrl}
                    alt={target.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-contain rounded-lg border border-white/[0.1]"
                  />
                )}
                <div className="absolute bottom-3 right-3 inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-black/70 border border-white/10 text-xs text-[#D5DAE4]">
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-[#60A5FA]" />
                  <span>Preparing pen…</span>
                </div>
              </div>
            ) : imgError ? (
              <div className="m-auto text-center space-y-3 max-w-sm p-6 rounded-xl bg-[#14161B] border border-white/[0.08]">
                <p className="text-sm text-rose-300">{imgError}</p>
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-lg bg-[#1E212B] text-xs font-medium text-white cursor-pointer"
                >
                  Back to results
                </button>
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
                  data-testid="annotation-canvas"
                  onPointerDown={handlePointerDown}
                  onPointerMove={handlePointerMove}
                  onPointerUp={handlePointerUp}
                  onPointerCancel={handlePointerUp}
                  style={{ width: `${displaySize.width}px`, height: `${displaySize.height}px` }}
                  className={`block rounded-lg border border-white/[0.12] shadow-2xl touch-none ${
                    shouldPan
                      ? isPanning
                        ? 'cursor-grabbing'
                        : 'cursor-grab'
                      : tool === 'text'
                      ? 'cursor-text'
                      : 'cursor-crosshair'
                  }`}
                />

                {/* In-Place Text Label Input right where the user clicked */}
                {textDraft && (() => {
                  const pos = computeTextOverlayPosition(
                    textDraft.x,
                    textDraft.y,
                    canvasDims.width,
                    canvasDims.height,
                    displaySize.width,
                    displaySize.height,
                    248,
                    40
                  );
                  return (
                    <>
                      <span
                        aria-hidden="true"
                        className="absolute z-10 w-2.5 h-2.5 -ml-1.5 -mt-1.5 rounded-full bg-[#3B82F6] ring-2 ring-white pointer-events-none"
                        style={{ left: `${pos.anchorX}px`, top: `${pos.anchorY}px` }}
                      />
                      <form
                        onSubmit={handleCommitText}
                        data-testid="studio-text-input-overlay"
                        style={{ left: `${pos.left}px`, top: `${pos.top}px` }}
                        className="absolute z-20 flex items-center gap-1.5 p-1.5 rounded-lg bg-[#141720]/95 border border-[#3B82F6] shadow-2xl backdrop-blur-sm"
                      >
                        <input
                          ref={textInputRef}
                          type="text"
                          value={textDraft.value}
                          onChange={(e) => setTextDraft({ ...textDraft, value: e.target.value })}
                          placeholder="Type label…"
                          aria-label="Annotation label text"
                          autoFocus
                          className="bg-transparent text-xs text-white placeholder-[#7E8594] outline-none px-1.5 w-36"
                        />
                        <button
                          type="submit"
                          className="px-2.5 py-1 rounded-md bg-[#3B82F6] hover:bg-[#2563EB] text-xs font-medium text-white cursor-pointer"
                        >
                          Place
                        </button>
                        <button
                          type="button"
                          onClick={() => setTextDraft(null)}
                          aria-label="Cancel text label"
                          className="p-1 text-[#9BA1AE] hover:text-white cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </form>
                    </>
                  );
                })()}
              </div>
            )}
          </div>

          {/* Subtle floating zoom reset pill when zoomed > 100% */}
          {!isLoadingImg && !imgError && zoom > 1 && (
            <div className="absolute bottom-4 right-4 z-10 inline-flex items-center gap-2 px-2.5 py-1 rounded-lg bg-[#0E1015]/90 border border-white/15 text-xs text-[#D5DAE4] shadow-lg backdrop-blur-sm">
              <span className="font-mono tabular-nums text-white">{Math.round(zoom * 100)}%</span>
              <span className="text-[#8E95A5] hidden sm:inline">Scroll to zoom · Hand/Space to pan</span>
              <button
                type="button"
                onClick={() => setZoom(1)}
                className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-white/10 hover:bg-white/20 text-white cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Reset</span>
              </button>
            </div>
          )}
        </div>

        {/* Right Panel: Chapter & Notes Metadata */}
        <aside className="w-full lg:w-80 border-t lg:border-t-0 lg:border-l border-white/[0.08] bg-[#12141B] p-5 flex flex-col gap-4 shrink-0 overflow-y-auto">
          <div>
            <h2 className="text-sm font-semibold text-white">Save to Chapter Deck</h2>
            <p className="text-xs text-[#8E95A5] mt-1">
              Draw directly on the image, add notes, and save to memory. Export your whole chapter as a PDF anytime.
            </p>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="annot-chapter" className="block text-xs font-medium text-[#B4BAC6]">
              Chapter Name
            </label>
            <input
              id="annot-chapter"
              type="text"
              value={chapter}
              onChange={(e) => setChapter(e.target.value)}
              placeholder="e.g. Biology Ch 6: Photosynthesis"
              className="w-full rounded-lg bg-[#0C0E13] border border-white/[0.1] focus:border-[#3B82F6] px-3 py-2 text-sm text-white outline-none"
            />
            {existingChapters.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {existingChapters.slice(0, 4).map((ch) => (
                  <button
                    key={ch}
                    type="button"
                    onClick={() => setChapter(ch)}
                    className={`px-2 py-1 rounded-md text-[11px] border transition-colors cursor-pointer ${
                      chapter === ch
                        ? 'bg-[#3B82F6]/20 border-[#3B82F6]/50 text-[#93C5FD]'
                        : 'bg-[#191C24] border-white/[0.08] text-[#9BA1AE] hover:text-white'
                    }`}
                  >
                    {ch}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="annot-title" className="block text-xs font-medium text-[#B4BAC6]">
              Diagram Title
            </label>
            <input
              id="annot-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Title for this study page"
              className="w-full rounded-lg bg-[#0C0E13] border border-white/[0.1] focus:border-[#3B82F6] px-3 py-2 text-sm text-white outline-none"
            />
          </div>

          <div className="space-y-1.5 flex-1 flex flex-col">
            <label htmlFor="annot-note" className="block text-xs font-medium text-[#B4BAC6]">
              Study Note (appears in PDF)
            </label>
            <textarea
              id="annot-note"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Write key formulas, definitions, or exam reminders…"
              rows={4}
              className="w-full flex-1 min-h-[100px] rounded-lg bg-[#0C0E13] border border-white/[0.1] focus:border-[#3B82F6] px-3 py-2 text-sm text-white placeholder-[#6D7483] outline-none resize-none"
            />
          </div>

          <button
            type="button"
            onClick={handleSave}
            disabled={isSaving || isLoadingImg || Boolean(imgError)}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#3B82F6] hover:bg-[#2563EB] disabled:opacity-45 text-sm font-medium text-white transition-colors cursor-pointer"
          >
            {savedSuccess ? (
              <>
                <Check className="w-4 h-4" />
                <span>Saved to Chapter</span>
              </>
            ) : isSaving ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Saving…</span>
              </>
            ) : (
              <>
                <Save className="w-4 h-4" />
                <span>Save to Chapter</span>
              </>
            )}
          </button>
        </aside>
      </div>
    </div>
  );
};
