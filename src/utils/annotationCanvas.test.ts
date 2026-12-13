import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MAX_ANNOTATION_ZOOM,
  MIN_ANNOTATION_ZOOM,
  clampAnnotationZoom,
  computeBackingCanvasDims,
  computeFittedCanvasSize,
  computeTextOverlayPosition,
  computeWheelZoom,
} from './annotationCanvas';

test('computeBackingCanvasDims upscales small fallback thumbnails for sharp zoomed drawing', () => {
  const dims = computeBackingCanvasDims(474, 316);
  assert.equal(dims.width, 1400);
  assert.equal(dims.height, 933);
});

test('computeBackingCanvasDims downscales huge images while preserving aspect ratio', () => {
  const dims = computeBackingCanvasDims(3600, 1800);
  assert.equal(dims.width, 1800);
  assert.equal(dims.height, 900);
});

test('computeFittedCanvasSize fills the stage at 100% zoom even for smaller source images', () => {
  const fitted = computeFittedCanvasSize(474, 316, 760, 560, 1);
  assert.equal(fitted.width, 760);
  assert.equal(fitted.height, 507);
});

test('computeFittedCanvasSize scales cleanly at 250% zoom for annotating fine details', () => {
  const base = computeFittedCanvasSize(1400, 933, 760, 560, 1);
  const zoomed = computeFittedCanvasSize(1400, 933, 760, 560, 2.5);
  assert.equal(zoomed.width, 1900);
  assert.ok(Math.abs(zoomed.height - base.height * 2.5) <= 2);
});

test('computeWheelZoom zooms in on scroll up, zooms out on scroll down, and clamps bounds', () => {
  const zoomedIn = computeWheelZoom(1, -120);
  assert.ok(zoomedIn > 1 && zoomedIn <= MAX_ANNOTATION_ZOOM);

  const zoomedOut = computeWheelZoom(zoomedIn, 120);
  assert.equal(zoomedOut, MIN_ANNOTATION_ZOOM);

  assert.equal(clampAnnotationZoom(9), MAX_ANNOTATION_ZOOM);
  assert.equal(clampAnnotationZoom(0.2), MIN_ANNOTATION_ZOOM);
});

test('computeTextOverlayPosition places floating input directly at clicked point and clamps near edges', () => {
  const mid = computeTextOverlayPosition(350, 250, 1400, 1000, 800, 560, 230, 40);
  assert.equal(mid.left, 200);
  assert.equal(mid.top, 140);

  const bottomRight = computeTextOverlayPosition(1380, 990, 1400, 1000, 800, 560, 230, 40);
  assert.equal(bottomRight.left, 800 - 230 - 6);
  assert.equal(bottomRight.top, 560 - 40 - 6);
});
