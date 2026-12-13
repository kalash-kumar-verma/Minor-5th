import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_VOICE_SHORTCUT,
  fitImageInBox,
  formatShortcut,
  matchesShortcut,
  shortcutFromKeyEvent,
} from './shortcutUtils';

test('formatShortcut produces clean human-readable combo labels', () => {
  assert.equal(formatShortcut(DEFAULT_VOICE_SHORTCUT), 'Space');
  assert.equal(
    formatShortcut({ enabled: true, ctrl: true, alt: false, shift: true, key: 'V', code: 'KeyV' }),
    'Ctrl + Shift + V'
  );
  assert.equal(
    formatShortcut({ enabled: true, ctrl: false, alt: true, shift: false, key: 'K', code: 'KeyK' }),
    'Alt + K'
  );
});

test('matchesShortcut ignores single-key Space inside text inputs but triggers outside', () => {
  const spaceEv = { key: ' ', code: 'Space', ctrlKey: false, altKey: false, shiftKey: false };
  assert.equal(matchesShortcut(spaceEv, DEFAULT_VOICE_SHORTCUT, true), false);
  assert.equal(matchesShortcut(spaceEv, DEFAULT_VOICE_SHORTCUT, false), true);

  // Reject extra unintended modifiers
  const ctrlSpaceEv = { key: ' ', code: 'Space', ctrlKey: true, altKey: false, shiftKey: false };
  assert.equal(matchesShortcut(ctrlSpaceEv, DEFAULT_VOICE_SHORTCUT, false), false);
});

test('matchesShortcut triggers Ctrl+Shift custom combo even while focused in input', () => {
  const cfg = { enabled: true, ctrl: true, alt: false, shift: true, key: 'V', code: 'KeyV' };
  const ev = { key: 'V', code: 'KeyV', ctrlKey: true, altKey: false, shiftKey: true };
  assert.equal(matchesShortcut(ev, cfg, true), true);
  assert.equal(matchesShortcut({ ...ev, shiftKey: false }, cfg, true), false);
});

test('shortcutFromKeyEvent ignores lone modifier keys and records valid combos', () => {
  assert.equal(
    shortcutFromKeyEvent({ key: 'Control', code: 'ControlLeft', ctrlKey: true, altKey: false, shiftKey: false }),
    null
  );
  const recorded = shortcutFromKeyEvent({
    key: 'k',
    code: 'KeyK',
    ctrlKey: false,
    altKey: true,
    shiftKey: false,
  });
  assert.deepEqual(recorded, {
    enabled: true,
    ctrl: false,
    alt: true,
    shift: false,
    key: 'K',
    code: 'KeyK',
  });
});

test('fitImageInBox preserves aspect ratio and centers inside PDF frame', () => {
  const landscape = fitImageInBox(1600, 800, 180, 140);
  assert.equal(landscape.width, 180);
  assert.equal(landscape.height, 90);
  assert.equal(landscape.offsetX, 0);
  assert.equal(landscape.offsetY, 25);

  const portrait = fitImageInBox(600, 1200, 180, 140);
  assert.equal(portrait.height, 140);
  assert.equal(portrait.width, 70);
  assert.equal(portrait.offsetX, 55);
  assert.equal(portrait.offsetY, 0);
});
