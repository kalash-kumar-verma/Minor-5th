export interface ShortcutConfig {
  enabled: boolean;
  ctrl: boolean;
  alt: boolean;
  shift: boolean;
  key: string; // Display key: 'Space', 'V', 'K', 'F2', etc.
  code: string; // KeyboardEvent.code: 'Space', 'KeyV', 'KeyK', etc.
}

export interface KeyEventLike {
  key: string;
  code: string;
  ctrlKey: boolean;
  altKey: boolean;
  shiftKey: boolean;
  metaKey?: boolean;
}

export const DEFAULT_VOICE_SHORTCUT: ShortcutConfig = {
  enabled: true,
  ctrl: false,
  alt: false,
  shift: false,
  key: 'Space',
  code: 'Space',
};

export const SHORTCUT_PRESETS: { label: string; config: ShortcutConfig }[] = [
  {
    label: 'Space',
    config: { enabled: true, ctrl: false, alt: false, shift: false, key: 'Space', code: 'Space' },
  },
  {
    label: 'Ctrl + Shift + Space',
    config: { enabled: true, ctrl: true, alt: false, shift: true, key: 'Space', code: 'Space' },
  },
  {
    label: 'Alt + V',
    config: { enabled: true, ctrl: false, alt: true, shift: false, key: 'V', code: 'KeyV' },
  },
  {
    label: 'Ctrl + Shift + S',
    config: { enabled: true, ctrl: true, alt: false, shift: true, key: 'S', code: 'KeyS' },
  },
  {
    label: 'Alt + Space',
    config: { enabled: true, ctrl: false, alt: true, shift: false, key: 'Space', code: 'Space' },
  },
];

const IGNORED_LONE_KEYS = new Set(['Control', 'Shift', 'Alt', 'Meta', 'CapsLock', 'Tab', 'Escape']);

export function normalizeKeyLabel(key: string, code: string): string {
  if (code === 'Space' || key === ' ') return 'Space';
  if (code.startsWith('Key') && code.length === 4) return code.slice(3).toUpperCase();
  if (code.startsWith('Digit') && code.length === 6) return code.slice(5);
  if (key.length === 1) return key.toUpperCase();
  return key;
}

export function formatShortcut(cfg: ShortcutConfig): string {
  const parts: string[] = [];
  if (cfg.ctrl) parts.push('Ctrl');
  if (cfg.alt) parts.push('Alt');
  if (cfg.shift) parts.push('Shift');
  parts.push(normalizeKeyLabel(cfg.key, cfg.code));
  return parts.join(' + ');
}

export function shortcutFromKeyEvent(e: KeyEventLike): ShortcutConfig | null {
  if (!e.key || IGNORED_LONE_KEYS.has(e.key)) return null;
  const label = normalizeKeyLabel(e.key, e.code || '');
  return {
    enabled: true,
    ctrl: Boolean(e.ctrlKey),
    alt: Boolean(e.altKey),
    shift: Boolean(e.shiftKey),
    key: label,
    code: e.code || (label === 'Space' ? 'Space' : `Key${label}`),
  };
}

export function matchesShortcut(
  e: KeyEventLike,
  cfg: ShortcutConfig,
  isInTextInput: boolean
): boolean {
  if (!cfg.enabled) return false;

  const hasStrongModifier = cfg.ctrl || cfg.alt;
  // Never hijack typing inside an input/textarea unless a Ctrl or Alt shortcut is explicitly configured
  if (isInTextInput && !hasStrongModifier) return false;

  if (Boolean(e.ctrlKey) !== cfg.ctrl) return false;
  if (Boolean(e.altKey) !== cfg.alt) return false;
  if (Boolean(e.shiftKey) !== cfg.shift) return false;
  if (e.metaKey) return false;

  if (cfg.code && e.code) {
    if (e.code === cfg.code) return true;
  }

  return normalizeKeyLabel(e.key, e.code || '') === normalizeKeyLabel(cfg.key, cfg.code || '');
}

const STORAGE_KEY = 'vocal_voice_shortcut_v1';

export function loadShortcutConfig(): ShortcutConfig {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_VOICE_SHORTCUT;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed.key === 'string') {
      return {
        enabled: parsed.enabled !== false,
        ctrl: Boolean(parsed.ctrl),
        alt: Boolean(parsed.alt),
        shift: Boolean(parsed.shift),
        key: parsed.key,
        code: typeof parsed.code === 'string' ? parsed.code : parsed.key === 'Space' ? 'Space' : `Key${parsed.key.toUpperCase()}`,
      };
    }
  } catch {
    // ignore
  }
  return DEFAULT_VOICE_SHORTCUT;
}

export function saveShortcutConfig(cfg: ShortcutConfig): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(cfg));
  } catch {
    // ignore
  }
}

export function fitImageInBox(
  imgWidth: number,
  imgHeight: number,
  boxWidth: number,
  boxHeight: number
): { width: number; height: number; offsetX: number; offsetY: number } {
  const safeW = imgWidth > 0 ? imgWidth : 4;
  const safeH = imgHeight > 0 ? imgHeight : 3;
  const ratio = Math.min(boxWidth / safeW, boxHeight / safeH);
  const width = Math.round(safeW * ratio * 100) / 100;
  const height = Math.round(safeH * ratio * 100) / 100;
  const offsetX = Math.round(((boxWidth - width) / 2) * 100) / 100;
  const offsetY = Math.round(((boxHeight - height) / 2) * 100) / 100;
  return { width, height, offsetX, offsetY };
}
