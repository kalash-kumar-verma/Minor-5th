import React, { useState, useEffect } from 'react';
import { Keyboard, Sparkles, Check, Mouse, RefreshCw, Layers } from 'lucide-react';
import { ShortcutConfig, VoiceTypingConfig } from '../../types';

interface ShortcutsPanelProps {
  shortcuts: ShortcutConfig;
  onUpdateShortcuts: (updated: Partial<ShortcutConfig>) => void;
  voiceTypingConfig: VoiceTypingConfig;
  onUpdateVoiceTyping: (updated: Partial<VoiceTypingConfig>) => void;
}

export const ShortcutsPanel: React.FC<ShortcutsPanelProps> = ({
  shortcuts,
  onUpdateShortcuts,
  voiceTypingConfig,
  onUpdateVoiceTyping,
}) => {
  const triggerKeys = [
    'Space',
    'Enter',
    'Shift',
    'Control',
    'Alt',
    ...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split(''),
  ];

  const [isRecordingTyping, setIsRecordingTyping] = useState(false);
  const [recordedSuccess, setRecordedSuccess] = useState(false);

  // Keyboard capture for interactive shortcut recording
  useEffect(() => {
    if (!isRecordingTyping) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopPropagation();

      // Ignore bare modifiers while user is holding them
      if (['Control', 'Shift', 'Alt', 'Meta'].includes(e.key)) {
        return;
      }

      // Determine Primary & Secondary modifiers
      let mod1: ShortcutConfig['typingModifier'] = 'none';
      let mod2: ShortcutConfig['typingSecondaryModifier'] = 'none';

      if (e.ctrlKey) {
        mod1 = 'ctrlKey';
        if (e.shiftKey) mod2 = 'shiftKey';
        else if (e.altKey) mod2 = 'altKey';
      } else if (e.altKey) {
        mod1 = 'altKey';
        if (e.shiftKey) mod2 = 'shiftKey';
      } else if (e.shiftKey) {
        mod1 = 'shiftKey';
      } else if (e.metaKey) {
        mod1 = 'metaKey';
        if (e.shiftKey) mod2 = 'shiftKey';
      }

      const keyName = e.code === 'Space' ? 'Space' : e.key.length === 1 ? e.key.toUpperCase() : e.key;

      // Construct readable representation
      const parts: string[] = [];
      if (mod1 !== 'none') parts.push(mod1 === 'ctrlKey' ? 'Ctrl' : mod1 === 'altKey' ? 'Alt' : mod1 === 'shiftKey' ? 'Shift' : 'Win');
      if (mod2 !== 'none') parts.push(mod2 === 'shiftKey' ? 'Shift' : mod2 === 'altKey' ? 'Alt' : 'Ctrl');
      parts.push(keyName);

      const shortcutString = parts.join(' + ');

      onUpdateShortcuts({
        typingModifier: mod1,
        typingSecondaryModifier: mod2,
        typingTriggerKey: keyName,
        typingShortcut: shortcutString,
      });

      onUpdateVoiceTyping({
        activationShortcut: shortcutString,
      });

      setIsRecordingTyping(false);
      setRecordedSuccess(true);
      setTimeout(() => setRecordedSuccess(false), 2000);
    };

    window.addEventListener('keydown', handleKeyDown, true);
    return () => {
      window.removeEventListener('keydown', handleKeyDown, true);
    };
  }, [isRecordingTyping, onUpdateShortcuts, onUpdateVoiceTyping]);

  // Apply a preset
  const applyPreset = (mod1: any, mod2: any, key: string, label: string) => {
    onUpdateShortcuts({
      typingModifier: mod1,
      typingSecondaryModifier: mod2,
      typingTriggerKey: key,
      typingShortcut: label,
    });
    onUpdateVoiceTyping({
      activationShortcut: label,
    });
  };

  const currentTypingShortcut =
    shortcuts.typingShortcut ||
    `${shortcuts.typingModifier !== 'none' ? `${shortcuts.typingModifier.replace('Key', '').toUpperCase()} + ` : ''}${
      shortcuts.typingSecondaryModifier !== 'none' ? `${shortcuts.typingSecondaryModifier.replace('Key', '').toUpperCase()} + ` : ''
    }${shortcuts.typingTriggerKey || 'Space'}`;

  return (
    <div className="flex flex-col h-full text-slate-200 p-4 gap-4 overflow-y-auto bg-[#0d1017]">
      {/* Title */}
      <div className="pb-2 border-b border-slate-800/80">
        <h3 className="text-xs font-semibold text-slate-100 tracking-wide">
          Shortcut Routing & Voice Activation
        </h3>
        <p className="text-[11px] text-slate-400 mt-0.5">
          Customize global hotkeys for Voice Typing, Voice Search, and Workspace
        </p>
      </div>

      {/* 1. SYSTEM-WIDE VOICE TYPING HOTKEY (EDITABLE) */}
      <div className="flex flex-col gap-2.5 p-3.5 bg-[#111623] border border-slate-800/80 rounded-xl">
        <div className="flex items-center justify-between">
          <label className="text-xs font-medium text-slate-100 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
            System Voice Typing Shortcut
          </label>
          <span className="text-[10px] text-slate-400 font-mono">Windows-Wide</span>
        </div>

        {/* Global Activation Row with Click to Rebind */}
        <div className="flex flex-col gap-2 bg-[#161d2d] p-2.5 rounded-lg border border-slate-750">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs text-slate-300">Global Activation</span>

            {/* Clickable / Editable Badge */}
            <button
              onClick={() => setIsRecordingTyping(true)}
              className={`flex items-center gap-1 font-mono text-[11px] px-2.5 py-1 rounded-md transition-all border ${
                isRecordingTyping
                  ? 'bg-indigo-600/30 border-indigo-400 text-white animate-pulse shadow-md shadow-indigo-500/20'
                  : recordedSuccess
                  ? 'bg-emerald-600/20 border-emerald-500/50 text-emerald-300'
                  : 'bg-[#1b2336] hover:bg-[#202b42] border-slate-700 text-indigo-300 hover:border-indigo-500/50'
              }`}
              title="Click to press and record a new shortcut combination"
            >
              {isRecordingTyping ? (
                <span className="text-indigo-200">Press keys now...</span>
              ) : recordedSuccess ? (
                <span className="flex items-center gap-1 text-emerald-400">
                  <Check className="w-3 h-3" /> Saved!
                </span>
              ) : (
                <span>{currentTypingShortcut}</span>
              )}
            </button>
          </div>

          {/* Quick instructions / rebind helper */}
          <div className="flex items-center justify-between text-[10px] text-slate-400 pt-1 border-t border-slate-800/60">
            <span>Click shortcut to record with keyboard, or use dropdowns below:</span>
            {isRecordingTyping && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setIsRecordingTyping(false);
                }}
                className="text-rose-400 hover:underline"
              >
                Cancel
              </button>
            )}
          </div>
        </div>

        {/* Dropdown controls for Modifier 1 + Modifier 2 + Key */}
        <div className="grid grid-cols-3 gap-2">
          {/* Modifier 1 */}
          <div>
            <span className="text-[10px] text-slate-400 font-mono block mb-1">Modifier 1</span>
            <select
              value={shortcuts.typingModifier || 'ctrlKey'}
              onChange={(e) => {
                const val = e.target.value as any;
                const m2 = shortcuts.typingSecondaryModifier || 'shiftKey';
                const k = shortcuts.typingTriggerKey || 'Space';
                const p1 = val === 'ctrlKey' ? 'Ctrl' : val === 'altKey' ? 'Alt' : val === 'shiftKey' ? 'Shift' : val === 'metaKey' ? 'Win' : '';
                const p2 = m2 === 'shiftKey' ? 'Shift' : m2 === 'altKey' ? 'Alt' : m2 === 'ctrlKey' ? 'Ctrl' : '';
                const full = [p1, p2, k].filter(Boolean).join(' + ');
                onUpdateShortcuts({ typingModifier: val, typingShortcut: full });
                onUpdateVoiceTyping({ activationShortcut: full });
              }}
              className="w-full bg-[#182030] border border-slate-750 text-slate-200 text-xs rounded-md px-2 py-1.5 outline-none focus:border-indigo-500 font-mono"
            >
              <option value="ctrlKey">Ctrl</option>
              <option value="altKey">Alt</option>
              <option value="shiftKey">Shift</option>
              <option value="metaKey">Win / Cmd</option>
              <option value="none">None</option>
            </select>
          </div>

          {/* Modifier 2 */}
          <div>
            <span className="text-[10px] text-slate-400 font-mono block mb-1">Modifier 2</span>
            <select
              value={shortcuts.typingSecondaryModifier || 'shiftKey'}
              onChange={(e) => {
                const val = e.target.value as any;
                const m1 = shortcuts.typingModifier || 'ctrlKey';
                const k = shortcuts.typingTriggerKey || 'Space';
                const p1 = m1 === 'ctrlKey' ? 'Ctrl' : m1 === 'altKey' ? 'Alt' : m1 === 'shiftKey' ? 'Shift' : m1 === 'metaKey' ? 'Win' : '';
                const p2 = val === 'shiftKey' ? 'Shift' : val === 'altKey' ? 'Alt' : val === 'ctrlKey' ? 'Ctrl' : '';
                const full = [p1, p2, k].filter(Boolean).join(' + ');
                onUpdateShortcuts({ typingSecondaryModifier: val, typingShortcut: full });
                onUpdateVoiceTyping({ activationShortcut: full });
              }}
              className="w-full bg-[#182030] border border-slate-750 text-slate-200 text-xs rounded-md px-2 py-1.5 outline-none focus:border-indigo-500 font-mono"
            >
              <option value="shiftKey">Shift</option>
              <option value="altKey">Alt</option>
              <option value="ctrlKey">Ctrl</option>
              <option value="none">None</option>
            </select>
          </div>

          {/* Key */}
          <div>
            <span className="text-[10px] text-slate-400 font-mono block mb-1">Trigger Key</span>
            <select
              value={shortcuts.typingTriggerKey || 'Space'}
              onChange={(e) => {
                const val = e.target.value;
                const m1 = shortcuts.typingModifier || 'ctrlKey';
                const m2 = shortcuts.typingSecondaryModifier || 'shiftKey';
                const p1 = m1 === 'ctrlKey' ? 'Ctrl' : m1 === 'altKey' ? 'Alt' : m1 === 'shiftKey' ? 'Shift' : m1 === 'metaKey' ? 'Win' : '';
                const p2 = m2 === 'shiftKey' ? 'Shift' : m2 === 'altKey' ? 'Alt' : m2 === 'ctrlKey' ? 'Ctrl' : '';
                const full = [p1, p2, val].filter(Boolean).join(' + ');
                onUpdateShortcuts({ typingTriggerKey: val, typingShortcut: full });
                onUpdateVoiceTyping({ activationShortcut: full });
              }}
              className="w-full bg-[#182030] border border-slate-750 text-slate-200 text-xs rounded-md px-2 py-1.5 outline-none focus:border-indigo-500 font-mono"
            >
              {triggerKeys.map((k) => (
                <option key={k} value={k}>
                  {k}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Quick Presets */}
        <div className="flex items-center gap-1.5 pt-1 overflow-x-auto">
          <span className="text-[10px] text-slate-400 shrink-0">Presets:</span>
          <button
            onClick={() => applyPreset('ctrlKey', 'shiftKey', 'Space', 'Ctrl + Shift + Space')}
            className="px-2 py-0.5 rounded text-[10px] bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors font-mono"
          >
            Ctrl+Shift+Space
          </button>
          <button
            onClick={() => applyPreset('altKey', 'none', 'Space', 'Alt + Space')}
            className="px-2 py-0.5 rounded text-[10px] bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors font-mono"
          >
            Alt+Space
          </button>
          <button
            onClick={() => applyPreset('ctrlKey', 'altKey', 'V', 'Ctrl + Alt + V')}
            className="px-2 py-0.5 rounded text-[10px] bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors font-mono"
          >
            Ctrl+Alt+V
          </button>
        </div>

        {/* Activation Mode */}
        <div className="flex items-center justify-between pt-2 border-t border-slate-800/60">
          <span className="text-xs text-slate-300 font-medium">Activation Mode</span>
          <select
            value={voiceTypingConfig.mode}
            onChange={(e) => onUpdateVoiceTyping({ mode: e.target.value as any })}
            className="bg-[#182030] border border-slate-700/60 text-slate-200 text-xs rounded-md px-2.5 py-1 outline-none"
          >
            <option value="toggle">Toggle Listening</option>
            <option value="pushToTalk">Push to Talk</option>
            <option value="continuous">Continuous</option>
          </select>
        </div>
      </div>

      {/* 2. VOICE SEARCH HOTKEY (EDITABLE) */}
      <div className="flex flex-col gap-2 p-3.5 bg-[#111623] border border-slate-800/80 rounded-xl">
        <div className="flex items-center justify-between">
          <label className="text-xs font-medium text-slate-100 flex items-center gap-1.5">
            <Keyboard className="w-3.5 h-3.5 text-cyan-400" />
            Voice Search Shortcut
          </label>
          <span className="text-[10px] text-slate-400 font-mono">Browser Search</span>
        </div>

        <div className="flex items-center gap-2 mt-1">
          <div className="flex-1">
            <span className="text-[10px] text-slate-400 font-mono block mb-1">Modifier</span>
            <select
              value={shortcuts.modifier}
              onChange={(e) => onUpdateShortcuts({ modifier: e.target.value as any })}
              className="w-full bg-[#182030] border border-slate-750 text-slate-200 text-xs rounded-md px-2 py-1.5 outline-none focus:border-cyan-500 font-mono"
            >
              <option value="ctrlKey">Ctrl</option>
              <option value="altKey">Alt</option>
              <option value="shiftKey">Shift</option>
              <option value="metaKey">Win / Cmd</option>
              <option value="none">None</option>
            </select>
          </div>

          <span className="text-slate-500 text-xs font-bold pt-4">+</span>

          <div className="flex-1">
            <span className="text-[10px] text-slate-400 font-mono block mb-1">Key</span>
            <select
              value={shortcuts.triggerKey}
              onChange={(e) => onUpdateShortcuts({ triggerKey: e.target.value })}
              className="w-full bg-[#182030] border border-slate-750 text-slate-200 text-xs rounded-md px-2 py-1.5 outline-none focus:border-cyan-500 font-mono"
            >
              {triggerKeys.map((k) => (
                <option key={k} value={k}>
                  {k}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="mt-1 flex items-center justify-between px-1 text-[10px] text-slate-400">
          <span>Active Search Trigger:</span>
          <span className="font-mono text-cyan-300">
            {shortcuts.modifier !== 'none' ? `${shortcuts.modifier.replace('Key', '').toUpperCase()} + ` : ''}
            {shortcuts.triggerKey.toUpperCase()}
          </span>
        </div>
      </div>

      {/* 3. WORKSPACE PREFERENCES */}
      <div className="flex flex-col gap-2 pt-1 border-t border-slate-800/80">
        <span className="text-xs font-medium text-slate-300">Workspace Behavior</span>

        {/* Smart Mode Toggle */}
        <label className="flex items-center justify-between p-2.5 rounded-lg bg-[#111623] border border-slate-800/80 cursor-pointer hover:border-slate-700 transition-colors">
          <div className="flex flex-col">
            <span className="text-xs font-medium text-slate-200">Smart Voice Mode</span>
            <span className="text-[10px] text-slate-400">Auto-routes to typing if text field is detected</span>
          </div>
          <input
            type="checkbox"
            checked={shortcuts.smartMode}
            onChange={(e) => {
              onUpdateShortcuts({ smartMode: e.target.checked });
              onUpdateVoiceTyping({ smartMode: e.target.checked });
            }}
            className="w-4 h-4 accent-blue-600 rounded cursor-pointer"
          />
        </label>

        {/* Focus Mode info */}
        <div className="p-2.5 rounded-lg bg-[#111623] border border-slate-800/80 flex items-center justify-between text-xs">
          <div className="flex flex-col">
            <span className="text-slate-200 font-medium">Focus Mode Shortcut</span>
            <span className="text-[10px] text-slate-400">Maximizes workspace and hides panels</span>
          </div>
          <div className="font-mono text-[10px] text-slate-300">
            <kbd className="px-1.5 py-0.5 rounded bg-slate-800 border border-slate-700">Ctrl+Shift+F</kbd>
          </div>
        </div>

        {/* Insertion method */}
        <div className="p-2.5 rounded-lg bg-[#111623] border border-slate-800/80 flex items-center justify-between text-xs">
          <div className="flex flex-col">
            <span className="text-slate-200 font-medium">Text Insertion Method</span>
            <span className="text-[10px] text-slate-400">How text is injected into foreground window</span>
          </div>
          <select
            value={voiceTypingConfig.insertMethod}
            onChange={(e) => onUpdateVoiceTyping({ insertMethod: e.target.value as any })}
            className="bg-[#182030] border border-slate-700/60 text-slate-200 text-xs rounded-md px-2 py-1 outline-none"
          >
            <option value="automatic">Automatic (Safe)</option>
            <option value="clipboard">Clipboard Fallback</option>
            <option value="direct">Direct Injection</option>
          </select>
        </div>
      </div>
    </div>
  );
};
