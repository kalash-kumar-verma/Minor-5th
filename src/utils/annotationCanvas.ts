export type AnnotationTool = 'pen' | 'highlighter' | 'arrow' | 'rect' | 'text' | 'pan';

export const MIN_ANNOTATION_ZOOM = 1;
export const MAX_ANNOTATION_ZOOM = 4;
export const ANNOTATION_ZOOM_STEP = 0.25;

export interface CanvasPoint {
  x: number;
  y: number;
}

export interface CanvasDimensions {
  width: number;
  height: number;
}

export type AnnotationItem =
  | {
      type: 'pen' | 'highlighter';
      color: string;
      size: number;
      points: CanvasPoint[];
    }
  | {
      type: 'arrow' | 'rect';
      color: string;
      size: number;
      start: CanvasPoint;
      end: CanvasPoint;
    }
  | {
      type: 'text';
      color: string;
      size: number;
      x: number;
      y: number;
      text: string;
    };

export const ANNOTATION_COLORS = [
  { hex: '#EF4444', label: 'Red' },
  { hex: '#FACC15', label: 'Yellow' },
  { hex: '#38BDF8', label: 'Blue' },
  { hex: '#22C55E', label: 'Green' },
  { hex: '#FFFFFF', label: 'White' },
  { hex: '#111827', label: 'Black' },
];

export const ANNOTATION_SIZES = [
  { value: 3, label: 'S' },
  { value: 6, label: 'M' },
  { value: 11, label: 'L' },
];

export function clampAnnotationZoom(zoom: number): number {
  if (!Number.isFinite(zoom)) return MIN_ANNOTATION_ZOOM;
  const clamped = Math.min(MAX_ANNOTATION_ZOOM, Math.max(MIN_ANNOTATION_ZOOM, zoom));
  return Math.round(clamped * 100) / 100;
}

/**
 * Ensures the internal backing canvas has crisp resolution for 2x-4x zoom drawing
 * even when the loaded image is a smaller fallback thumbnail (e.g. 474x316).
 */
export function computeBackingCanvasDims(
  naturalWidth: number,
  naturalHeight: number,
  minLongSide = 1400,
  maxLongSide = 1800
): CanvasDimensions {
  const natW = Math.max(1, naturalWidth || 1000);
  const natH = Math.max(1, naturalHeight || 700);
  const longSide = Math.max(natW, natH);

  let scale = 1;
  if (longSide < minLongSide) {
    scale = minLongSide / longSide;
  } else if (longSide > maxLongSide) {
    scale = maxLongSide / longSide;
  }

  return {
    width: Math.max(1, Math.round(natW * scale)),
    height: Math.max(1, Math.round(natH * scale)),
  };
}

/**
 * Computes exact CSS display dimensions so the canvas fills the available stage
 * container at 100% zoom (matching full-size `object-contain` view with zero shrinking)
 * and scales cleanly up to 400% when zooming in to annotate fine details.
 */
export function computeFittedCanvasSize(
  canvasWidth: number,
  canvasHeight: number,
  stageWidth: number,
  stageHeight: number,
  zoom = 1
): CanvasDimensions {
  const safeCanvasW = Math.max(1, canvasWidth || 1000);
  const safeCanvasH = Math.max(1, canvasHeight || 700);
  const safeStageW = Math.max(120, stageWidth || 640);
  const safeStageH = Math.max(120, stageHeight || 420);
  const safeZoom = clampAnnotationZoom(zoom);

  const fitScale = Math.min(safeStageW / safeCanvasW, safeStageH / safeCanvasH);
  return {
    width: Math.max(1, Math.round(safeCanvasW * fitScale * safeZoom)),
    height: Math.max(1, Math.round(safeCanvasH * fitScale * safeZoom)),
  };
}

/**
 * Computes the next zoom level from a mouse wheel deltaY event.
 * Negative deltaY (scroll up) zooms in; positive deltaY (scroll down) zooms out.
 */
export function computeWheelZoom(currentZoom: number, deltaY: number): number {
  if (!Number.isFinite(deltaY) || deltaY === 0) {
    return clampAnnotationZoom(currentZoom);
  }
  const direction = deltaY < 0 ? 1 : -1;
  const magnitude = Math.min(0.3, Math.max(0.15, Math.abs(deltaY) / 500));
  return clampAnnotationZoom(currentZoom + direction * magnitude);
}

/**
 * Computes exact pixel coordinates inside the displayed canvas wrapper so a
 * floating text box appears directly where the user clicked (at any zoom level)
 * while staying inside the visible canvas edges.
 */
export function computeTextOverlayPosition(
  canvasX: number,
  canvasY: number,
  canvasWidth: number,
  canvasHeight: number,
  displayWidth: number,
  displayHeight: number,
  boxWidth = 230,
  boxHeight = 40,
  margin = 6
): { left: number; top: number; anchorX: number; anchorY: number } {
  const safeCanvasW = Math.max(1, canvasWidth || 1);
  const safeCanvasH = Math.max(1, canvasHeight || 1);
  const safeDispW = Math.max(boxWidth + margin * 2, displayWidth || boxWidth + margin * 2);
  const safeDispH = Math.max(boxHeight + margin * 2, displayHeight || boxHeight + margin * 2);

  const anchorX = Math.round((canvasX / safeCanvasW) * safeDispW);
  const anchorY = Math.round((canvasY / safeCanvasH) * safeDispH);

  const left = Math.max(margin, Math.min(safeDispW - boxWidth - margin, anchorX));
  const top = Math.max(margin, Math.min(safeDispH - boxHeight - margin, anchorY));

  return { left, top, anchorX, anchorY };
}

export function drawAnnotation(ctx: CanvasRenderingContext2D, item: AnnotationItem) {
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

    ctx.fillStyle = item.color === '#111827' ? 'rgba(255,255,255,0.88)' : 'rgba(12,13,16,0.78)';
    ctx.beginPath();
    ctx.roundRect(item.x - padX, item.y - padY, boxW, boxH, 6);
    ctx.fill();

    ctx.fillStyle = item.color;
    ctx.fillText(item.text, item.x, item.y);
  }

  ctx.restore();
}

export function buildCandidateProxySources(url: string, thumbnailUrl?: string): string[] {
  const sources: string[] = [];
  if (url) {
    sources.push(url.startsWith('data:') ? url : `/api/image-proxy?url=${encodeURIComponent(url)}`);
  }
  if (thumbnailUrl && thumbnailUrl !== url) {
    sources.push(
      thumbnailUrl.startsWith('data:')
        ? thumbnailUrl
        : `/api/image-proxy?url=${encodeURIComponent(thumbnailUrl)}`
    );
  }
  return sources;
}
