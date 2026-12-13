import test from 'node:test';
import assert from 'node:assert/strict';
import {
  INITIAL_PROGRESS,
  MAX_TRICKLE_PROGRESS,
  nextTrickleProgress,
  normalizeAudioInputs,
} from './loadingProgress';

test('nextTrickleProgress starts at INITIAL_PROGRESS and approaches MAX_TRICKLE_PROGRESS asymptotically', () => {
  let p = nextTrickleProgress(0);
  assert.equal(p, INITIAL_PROGRESS);

  const steps: number[] = [p];
  for (let i = 0; i < 40; i++) {
    const next = nextTrickleProgress(p);
    assert.ok(next >= p, 'progress must be monotonically non-decreasing');
    assert.ok(next <= MAX_TRICKLE_PROGRESS, 'progress must never exceed trickle cap before completion');
    p = next;
    steps.push(p);
  }

  // First jump is faster than later jumps (YouTube feel)
  const firstStepDelta = steps[1] - steps[0];
  const tenthStepDelta = steps[10] - steps[9];
  assert.ok(firstStepDelta > tenthStepDelta);
  assert.equal(p, MAX_TRICKLE_PROGRESS);
});

test('normalizeAudioInputs deduplicates audioinput devices and falls back cleanly when empty', () => {
  const empty = normalizeAudioInputs([]);
  assert.deepEqual(empty, [{ deviceId: 'default', label: 'System Default Microphone' }]);

  const normalized = normalizeAudioInputs([
    { kind: 'audiooutput', deviceId: 'spk-1', label: 'Speakers' },
    { kind: 'audioinput', deviceId: 'mic-1', label: 'USB Studio Mic' },
    { kind: 'audioinput', deviceId: 'mic-1', label: 'USB Studio Mic Duplicate' },
    { kind: 'audioinput', deviceId: 'mic-2', label: '' },
  ]);

  assert.equal(normalized.length, 3);
  assert.equal(normalized[0].deviceId, 'default');
  assert.equal(normalized[1].label, 'USB Studio Mic');
  assert.equal(normalized[2].label, 'Microphone 1');
});
