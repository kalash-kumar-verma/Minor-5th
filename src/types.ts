export type VoiceMode = 'search' | 'typing' | 'smart';

export type SignalState = 'STANDBY' | 'LISTENING' | 'PROCESSING' | 'SUCCESS' | 'ERROR';

export type VoiceTypingStatus =
  | 'idle'
  | 'detecting'
  | 'ready'
  | 'listening'
  | 'processing'
  | 'inserting'
  | 'inserted'
  | 'no-field';

export interface NoteItem {
  id: string;
  title: string;
  content: string;
  updatedAt: number;
}

export interface SearchLogItem {
  id: string;
  query: string;
  timestamp: number;
  status: 'success' | 'error';
  source: 'voice' | 'manual' | 'typing';
  mode?: VoiceMode;
  targetApp?: string;
}

export interface ShortcutConfig {
  modifier: 'ctrlKey' | 'altKey' | 'shiftKey' | 'metaKey' | 'none';
  triggerKey: string;
  typingModifier: 'ctrlKey' | 'altKey' | 'shiftKey' | 'metaKey' | 'none';
  typingSecondaryModifier: 'shiftKey' | 'altKey' | 'ctrlKey' | 'none';
  typingTriggerKey: string;
  typingShortcut: string; // e.g. "Ctrl + Shift + Space"
  mouseTrigger: number | null; // null, 0 (left), 1 (middle), 2 (right), 3, 4
  autoListen: boolean;
  continuousListen: boolean;
  pushToTalk: boolean;
  smartMode: boolean;
}

export interface VoiceTypingConfig {
  enabled: boolean;
  activationShortcut: string;
  mode: 'pushToTalk' | 'toggle' | 'continuous';
  language: string;
  insertMethod: 'automatic' | 'clipboard' | 'direct';
  showTranscription: boolean;
  soundFeedback: boolean;
  smartMode: boolean;
  startWithWindows: boolean;
}

export type UtilityPanelId = 'signal' | 'neural' | 'shortcuts' | 'notes' | 'logs';
