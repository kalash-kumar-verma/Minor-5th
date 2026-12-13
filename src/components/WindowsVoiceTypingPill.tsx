import React, { useState, useRef, useEffect } from 'react';
import {
  Mic,
  MicOff,
  Sparkles,
  Check,
  CornerDownLeft,
  X,
  Volume2,
  Sliders,
  Settings2,
  HelpCircle,
  Copy,
  ChevronDown,
  GripHorizontal,
  Wand2,
  Keyboard,
  Info,
  RefreshCw,
  Play
} from 'lucide-react';
import { VoiceTypingStatus } from '../types';

interface WindowsVoiceTypingPillProps {
  status: VoiceTypingStatus;
  isListening: boolean;
  transcript: string;
  interimTranscript?: string;
  targetApp: string;
  hasTextField: boolean;
  autoPunctuate: boolean;
  errorMessage?: string | null;
  onToggleAutoPunctuate: () => void;
  onToggleListening: () => void;
  onStopListening: () => void;
  onInsertNow: (text?: string) => void;
  onLaunchWindowsNativeVoiceTyping: () => void;
  onSimulateDictation?: (sampleText: string) => void;
  onClearError?: () => void;
  shortcutLabel?: string;
}

const SAMPLE_DICTATIONS = [
  'Draft an outline for the quarterly product roadmap with key milestones.',
  'Send quick update to the engineering team regarding the new release.',
  'What are the primary differences between cloud-native and serverless architecture?',
  'Remember to schedule follow up meeting for tomorrow morning at 10 AM.',
];

export const WindowsVoiceTypingPill: React.FC<WindowsVoiceTypingPillProps> = ({
  status,
  isListening,
  transcript,
  interimTranscript,
  targetApp,
  hasTextField,
  autoPunctuate,
  errorMessage,
  onToggleAutoPunctuate,
  onToggleListening,
  onStopListening,
  onInsertNow,
  onLaunchWindowsNativeVoiceTyping,
  onSimulateDictation,
  onClearError,
  shortcutLabel = 'Alt + Space',
}) => {
  const [showMenu, setShowMenu] = useState(false);
  const [showCommands, setShowCommands] = useState(false);
  const [copied, setCopied] = useState(false);

  // Draggable positioning state
  const [position, setPosition] = useState({ x: 0, y: 16 });
  const [isDragging, setIsDragging] = useState(false);
  const dragRef = useRef<{ startX: number; startY: number; initialX: number; initialY: number }>({
    startX: 0,
    startY: 0,
    initialX: 0,
    initialY: 16,
  });

  const displayText = interimTranscript || transcript;

  // Handle Dragging
  const handleMouseDown = (e: React.MouseEvent) => {
    if ((e.target as HTMLElement).closest('button')) return;
    setIsDragging(true);
    dragRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      initialX: position.x,
      initialY: position.y,
    };
  };

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!isDragging) return;
      const dx = e.clientX - dragRef.current.startX;
      const dy = e.clientY - dragRef.current.startY;
      setPosition({
        x: dragRef.current.initialX + dx,
        y: Math.max(8, Math.min(window.innerHeight - 80, dragRef.current.initialY + dy)),
      });
    };

    const handleMouseUp = () => {
      setIsDragging(false);
    };

    if (isDragging) {
      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleMouseUp);
    }
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isDragging]);

  const handleCopy = () => {
    if (!displayText) return;
    navigator.clipboard.writeText(displayText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div
      style={{
        transform: `translate(calc(-50% + ${position.x}px), ${position.y}px)`,
      }}
      className="fixed top-0 left-1/2 z-50 pointer-events-auto select-none transition-shadow animate-in fade-in slide-in-from-top-3 flex flex-col items-center"
    >
      {/* Main Windows 11 Voice Typing Floating Pill */}
      <div
        onMouseDown={handleMouseDown}
        className={`flex items-center gap-2 bg-[#101422]/95 backdrop-blur-2xl border ${
          errorMessage
            ? 'border-amber-500/70 shadow-amber-500/10'
            : isListening
            ? 'border-cyan-500/80 shadow-cyan-500/20'
            : 'border-slate-700/80'
        } shadow-2xl rounded-full px-3 py-1.5 max-w-[94vw] md:max-w-[760px] cursor-grab active:cursor-grabbing transition-all`}
      >
        {/* Drag Handle Indicator */}
        <div className="text-slate-500 hover:text-slate-300 px-0.5 cursor-grab" title="Drag voice typing pill anywhere">
          <GripHorizontal className="w-3.5 h-3.5" />
        </div>

        {/* Glowing Windows 11 Style Mic Button */}
        <button
          onClick={onToggleListening}
          className={`relative w-8 h-8 rounded-full flex items-center justify-center transition-all shrink-0 ${
            isListening
              ? 'bg-cyan-500 text-white shadow-lg shadow-cyan-500/50 scale-105'
              : errorMessage
              ? 'bg-amber-600/30 text-amber-300 border border-amber-500/50'
              : 'bg-[#1a2136] hover:bg-[#242f4c] text-slate-200 border border-slate-700'
          }`}
          title={isListening ? 'Listening... Click to pause' : `Click to dictate (${shortcutLabel})`}
        >
          {isListening && (
            <span className="absolute inset-0 rounded-full animate-ping bg-cyan-400 opacity-60 pointer-events-none" />
          )}
          <Mic className={`w-4 h-4 ${isListening ? 'animate-pulse' : ''}`} />
        </button>

        {/* Live Audio Waves / Status Indicator */}
        <div className="flex items-center gap-2 pl-1">
          {isListening ? (
            <div className="flex items-center gap-0.5 h-3 shrink-0">
              <span className="w-1 h-2 bg-cyan-400 rounded-full animate-pulse" />
              <span className="w-1 h-3.5 bg-blue-400 rounded-full animate-pulse delay-75" />
              <span className="w-1 h-2.5 bg-indigo-400 rounded-full animate-pulse delay-150" />
            </div>
          ) : errorMessage ? (
            <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse shrink-0" />
          ) : (
            <span className="w-2 h-2 rounded-full bg-emerald-400/80 shrink-0" />
          )}

          {/* Transcript / Listening Text */}
          <div className="flex flex-col justify-center min-w-[150px] max-w-[240px] md:max-w-[340px]">
            {displayText ? (
              <span className="text-xs text-slate-100 font-normal truncate font-sans">
                "{displayText}"
              </span>
            ) : isListening ? (
              <span className="text-xs text-cyan-300 font-medium">
                Listening... Speak naturally
              </span>
            ) : status === 'inserted' ? (
              <span className="text-xs text-emerald-400 font-medium flex items-center gap-1">
                <Check className="w-3.5 h-3.5" /> Text typed into active field
              </span>
            ) : errorMessage ? (
              <span className="text-xs text-amber-300 font-medium truncate">
                Notice: speech paused • Click Test or Win+H
              </span>
            ) : (
              <span className="text-xs text-slate-300">
                Voice Typing • Press <b className="text-white">{shortcutLabel}</b>
              </span>
            )}
          </div>
        </div>

        {/* Vertical Divider */}
        <div className="w-px h-4 bg-slate-700/80 mx-0.5 shrink-0" />

        {/* Auto-Detect Target Badge */}
        <div
          className="flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-full bg-[#161d2e] border border-slate-700/80 text-slate-300 font-mono shrink-0"
          title="Auto-detects active text field: speaks directly into whatever text box or note is focused"
        >
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0" />
          <span className="truncate max-w-[120px]">
            {targetApp || 'Active Field'}
          </span>
        </div>

        {/* Auto-Punctuate Toggle Button */}
        <button
          onClick={onToggleAutoPunctuate}
          className={`hidden sm:flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full border transition-colors shrink-0 ${
            autoPunctuate
              ? 'bg-blue-600/20 border-blue-500/40 text-blue-300 font-medium'
              : 'bg-slate-800/60 border-slate-750 text-slate-400 hover:text-slate-200'
          }`}
          title="Windows 11 Auto-Punctuation: automatically adds periods, commas, and capitalizes sentences"
        >
          <span>Auto-punctuate</span>
          <span className="font-semibold text-[9px]">{autoPunctuate ? 'ON' : 'OFF'}</span>
        </button>

        {/* Native Windows Win + H Action Button */}
        <button
          onClick={onLaunchWindowsNativeVoiceTyping}
          className="flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-gradient-to-r from-blue-600/25 to-indigo-600/25 hover:from-blue-600/40 hover:to-indigo-600/40 text-blue-200 hover:text-white border border-blue-500/40 transition-all shadow-sm shrink-0"
          title="Launch Windows 10/11 Native Voice Typing (Win + H)"
        >
          <span className="text-[11px]">🪟</span>
          <span className="hidden md:inline">Win + H</span>
        </button>

        {/* Settings & Voice Commands Dropdown Button */}
        <button
          onClick={() => setShowMenu(!showMenu)}
          className={`w-7 h-7 rounded-full flex items-center justify-center transition-colors shrink-0 ${
            showMenu ? 'bg-slate-700 text-white' : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/80'
          }`}
          title="Voice Typing settings & voice commands"
        >
          <Settings2 className="w-3.5 h-3.5" />
        </button>

        {/* Close Button */}
        <button
          onClick={onStopListening}
          className="w-7 h-7 rounded-full flex items-center justify-center text-slate-400 hover:text-white hover:bg-slate-800 transition-colors shrink-0"
          title="Close voice typing pill"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Settings & Voice Commands Popover */}
      {showMenu && (
        <div className="mt-2 w-80 bg-[#121626] border border-slate-750 rounded-2xl shadow-2xl p-3 text-xs text-slate-200 animate-in fade-in zoom-in-95">
          <div className="flex items-center justify-between border-b border-slate-800 pb-2 mb-2.5">
            <span className="font-semibold text-slate-200 flex items-center gap-1.5">
              <Settings2 className="w-3.5 h-3.5 text-blue-400" />
              Windows Voice Typing Settings
            </span>
            <button
              onClick={() => setShowMenu(false)}
              className="text-slate-400 hover:text-white p-0.5 rounded"
            >
              <X className="w-3 h-3" />
            </button>
          </div>

          {/* Auto-punctuation row */}
          <div className="flex items-center justify-between py-1.5 px-2 rounded-lg bg-slate-900/60 mb-2">
            <div>
              <p className="font-medium text-slate-200">Auto-punctuation</p>
              <p className="text-[10px] text-slate-400">Capitalize sentences & add commas/periods</p>
            </div>
            <button
              onClick={onToggleAutoPunctuate}
              className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold transition-colors ${
                autoPunctuate
                  ? 'bg-blue-600 text-white'
                  : 'bg-slate-800 text-slate-400'
              }`}
            >
              {autoPunctuate ? 'ON' : 'OFF'}
            </button>
          </div>

          {/* Voice Commands Cheat Sheet */}
          <div className="mb-2.5">
            <button
              onClick={() => setShowCommands(!showCommands)}
              className="w-full flex items-center justify-between py-1 px-1.5 text-slate-300 hover:text-white text-[11px] font-medium"
            >
              <span className="flex items-center gap-1 text-cyan-400">
                <HelpCircle className="w-3.5 h-3.5" /> Spoken Voice Commands
              </span>
              <ChevronDown className={`w-3.5 h-3.5 transition-transform ${showCommands ? 'rotate-180' : ''}`} />
            </button>

            {showCommands && (
              <div className="mt-1 p-2 bg-[#0d101a] rounded-xl border border-slate-800 text-[10px] space-y-1 text-slate-300">
                <div className="flex justify-between">
                  <span className="text-slate-400">Say "period" / "full stop"</span>
                  <span className="font-mono text-cyan-300">.</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Say "comma"</span>
                  <span className="font-mono text-cyan-300">,</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Say "question mark"</span>
                  <span className="font-mono text-cyan-300">?</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Say "exclamation point"</span>
                  <span className="font-mono text-cyan-300">!</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Say "new line" / "enter"</span>
                  <span className="font-mono text-cyan-300">↵ newline</span>
                </div>
              </div>
            )}
          </div>

          {/* Test Sample Dictation (Solves microphone errors immediately!) */}
          <div className="pt-2 border-t border-slate-800">
            <p className="text-[10px] text-slate-400 mb-1.5 flex items-center gap-1 font-medium">
              <Play className="w-3 h-3 text-emerald-400" />
              Test Voice Typing Instantly:
            </p>
            <div className="space-y-1">
              {SAMPLE_DICTATIONS.map((sample, idx) => (
                <button
                  key={idx}
                  onClick={() => {
                    if (onSimulateDictation) onSimulateDictation(sample);
                    else onInsertNow(sample);
                    setShowMenu(false);
                  }}
                  className="w-full text-left p-1.5 rounded-lg bg-slate-900/60 hover:bg-slate-800 border border-slate-800/80 text-[10px] text-slate-300 hover:text-white truncate transition-colors flex items-center gap-1.5"
                >
                  <Wand2 className="w-3 h-3 text-cyan-400 shrink-0" />
                  <span className="truncate">"{sample}"</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Helpful shortcut hint under pill */}
      <div className="flex items-center justify-center gap-2 pt-1 text-[10px] text-slate-400">
        <span>Windows Voice Typing: Press <b>Win + H</b> or <b>{shortcutLabel}</b> in any app</span>
      </div>
    </div>
  );
};
