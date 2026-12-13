/**
 * Pure utilities for YouTube-style asymptotic top loading bar progress
 * and clean audio input device labeling.
 */

export const INITIAL_PROGRESS = 22;
export const MAX_TRICKLE_PROGRESS = 92;

/**
 * Computes the next trickle percentage (0..100) for an active loading bar.
 * Starts fast like YouTube's red progress bar, then slows asymptotically toward 92%
 * so the user immediately sees motion without stalling prematurely at 100%.
 */
export function nextTrickleProgress(current: number): number {
  if (!Number.isFinite(current) || current < INITIAL_PROGRESS) {
    return INITIAL_PROGRESS;
  }
  if (current >= MAX_TRICKLE_PROGRESS) {
    return MAX_TRICKLE_PROGRESS;
  }
  const remaining = MAX_TRICKLE_PROGRESS - current;
  const delta = Math.max(0.9, remaining * 0.19);
  return Math.min(MAX_TRICKLE_PROGRESS, +(current + delta).toFixed(2));
}

export interface AudioInputOption {
  deviceId: string;
  label: string;
}

/**
 * Normalizes raw MediaDeviceInfo entries into a deduplicated, user-friendly
 * microphone list that always includes a safe system-default option.
 */
export function normalizeAudioInputs(
  devices: ReadonlyArray<{ kind: string; deviceId: string; label?: string }>
): AudioInputOption[] {
  const seen = new Set<string>();
  const inputs: AudioInputOption[] = [];
  let unnamedCount = 0;

  for (const d of devices) {
    if (d.kind !== 'audioinput') continue;
    const id = (d.deviceId || '').trim();
    if (!id || seen.has(id)) continue;
    seen.add(id);

    const rawLabel = (d.label || '').trim();
    let label = rawLabel;
    if (!label) {
      unnamedCount += 1;
      label = id === 'default' ? 'System Default Microphone' : `Microphone ${unnamedCount}`;
    }
    inputs.push({ deviceId: id, label });
  }

  if (inputs.length === 0) {
    return [{ deviceId: 'default', label: 'System Default Microphone' }];
  }

  // Ensure a clear default choice appears first when browser only returns raw IDs
  const hasDefault = inputs.some((item) => item.deviceId === 'default');
  if (!hasDefault) {
    return [{ deviceId: 'default', label: 'System Default Microphone' }, ...inputs];
  }

  return inputs;
}
