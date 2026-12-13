import React from 'react';
import { Mic, MicOff, Search, Keyboard, AlertCircle, Copy, PlusSquare, ArrowUpRight, Check, CornerDownLeft } from 'lucide-react';
import { SignalState, VoiceMode } from '../../types';

interface SignalPanelProps {
  signalState: SignalState;
  isListening: boolean;
  transcript: string;
  error: string | null;
  voiceMode: VoiceMode;
  onSetVoiceMode: (mode: VoiceMode) => void;
  onToggleListen: () => void;
  onClearError: () => void;
  onSendToCanvas?: (text: string) => void;
  onSendToNotes?: (text: string) => void;
  onInsertActiveField?: (text: string) => void;
  triggerKeyText: string;
  typingShortcutText: string;
}

export const SignalPanel: React.FC<SignalPanelProps> = ({
  signalState,
  isListening,
  transcript,
  error,
  voiceMode,
  onSetVoiceMode,
  onToggleListen,
  onClearError,
  onSendToCanvas,
  onSendToNotes,
  onInsertActiveField,
  triggerKeyText,
  typingShortcutText,
}) => {
  const [copied, setCopied] = React.useState(false);

  const handleCopy = () => {
    if (!transcript) return;
    navigator.clipboard.writeText(transcript);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const getStatusBadge = () => {
    switch (signalState) {
      case 'LISTENING':
        return { text: 'Listening...', color: 'text-rose-400 bg-rose-500/10 border-rose-500/30' };
      case 'PROCESSING':
        return { text: 'Processing', color: 'text-amber-400 bg-amber-500/10 border-amber-500/30' };
      case 'SUCCESS':
        return { text: 'Completed', color: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30' };
      case 'ERROR':
        return { text: 'Error', color: 'text-red-400 bg-red-500/10 border-red-500/30' };
      default:
        return { text: 'Ready', color: 'text-slate-400 bg-slate-800/40 border-slate-700/50' };
    }
  };

  const badge = getStatusBadge();

  return (
    <div className="flex flex-col h-full text-slate-200 bg-[#0d1017] select-text">
      {/* Mode Switcher: Voice Search vs System Voice Typing */}
      <div className="p-3 border-b border-slate-800/80 bg-[#10141e] select-none">
        <div className="flex items-center justify-between mb-2">
          <span className="text-[11px] font-medium text-slate-400">Primary Voice Action</span>
          <span className={`px-2 py-0.5 rounded text-[10px] font-mono border ${badge.color}`}>
            {badge.text}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-1.5 p-1 bg-[#161c29] rounded-lg border border-slate-800">
          <button
            onClick={() => onSetVoiceMode('search')}
            className={`py-1.5 px-2 rounded-md text-xs font-medium transition-colors flex items-center justify-center gap-1.5 ${
              voiceMode === 'search'
                ? 'bg-slate-700/80 text-white shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Search className="w-3.5 h-3.5 text-cyan-400" />
            <span>Voice Search</span>
          </button>
          <button
            onClick={() => onSetVoiceMode('typing')}
            className={`py-1.5 px-2 rounded-md text-xs font-medium transition-colors flex items-center justify-center gap-1.5 ${
              voiceMode === 'typing'
                ? 'bg-slate-700/80 text-white shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Keyboard className="w-3.5 h-3.5 text-indigo-400" />
            <span>Voice Typing</span>
          </button>
        </div>

        <div className="mt-2 text-[10px] text-slate-400 font-mono flex justify-between px-0.5">
          <span>{voiceMode === 'typing' ? 'System-wide Text Injection' : 'Google Search Launch'}</span>
          <span className="text-slate-300">
            {voiceMode === 'typing' ? typingShortcutText : triggerKeyText}
          </span>
        </div>
      </div>

      {/* Visualizer & Mic Trigger */}
      <div className="p-4 flex flex-col items-center justify-center bg-[#0e121b] border-b border-slate-800/80 min-h-[140px] select-none">
        {isListening ? (
          <div className="flex flex-col items-center gap-3">
            {/* Calm, elegant sound waveform */}
            <div className="flex items-center justify-center gap-1 h-10 w-44">
              {[30, 60, 90, 50, 80, 100, 65, 85, 45, 75, 55, 30].map((h, i) => (
                <div
                  key={i}
                  className="w-1 bg-gradient-to-t from-blue-500 to-cyan-300 rounded-full animate-pulse"
                  style={{
                    height: `${Math.max(20, h * 0.8)}%`,
                    animationDelay: `${i * 0.07}s`,
                    animationDuration: '0.7s',
                  }}
                />
              ))}
            </div>
            <p className="text-xs text-rose-400 font-medium flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping" />
              {voiceMode === 'typing' ? 'Listening for text to type...' : 'Listening for search query...'}
            </p>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-2 text-center">
            <div className="w-11 h-11 rounded-full bg-[#182030] border border-slate-700/60 flex items-center justify-center text-slate-400 shadow-sm">
              <Mic className="w-5 h-5 text-blue-400" />
            </div>
            <p className="text-xs font-medium text-slate-200">
              {voiceMode === 'typing' ? 'Voice Typing Ready' : 'Voice Search Ready'}
            </p>
            <p className="text-[11px] text-slate-400 max-w-[260px] leading-relaxed">
              Press{' '}
              <span className="font-mono text-blue-300 font-medium">
                {voiceMode === 'typing' ? typingShortcutText : triggerKeyText}
              </span>{' '}
              or click below to start dictation.
            </p>
          </div>
        )}

        <div className="w-full mt-3">
          <button
            onClick={onToggleListen}
            className={`w-full py-2 px-3 rounded-lg text-xs font-medium flex items-center justify-center gap-2 transition-colors ${
              isListening
                ? 'bg-rose-600 hover:bg-rose-500 text-white'
                : 'bg-blue-600 hover:bg-blue-500 text-white shadow-sm'
            }`}
          >
            {isListening ? (
              <>
                <MicOff className="w-4 h-4" /> Stop Dictating
              </>
            ) : (
              <>
                <Mic className="w-4 h-4" /> Start {voiceMode === 'typing' ? 'Voice Typing' : 'Voice Search'}
              </>
            )}
          </button>
        </div>
      </div>

      {/* Live Stream Transcription Area */}
      <div className="flex-1 p-3 flex flex-col min-h-0 bg-[#0c1017]">
        <div className="flex items-center justify-between mb-2 select-none">
          <span className="text-[11px] font-medium text-slate-400">
            Transcription
          </span>
          {transcript && (
            <div className="flex items-center gap-1">
              <button
                onClick={handleCopy}
                className="p-1 text-slate-400 hover:text-white rounded hover:bg-slate-800 transition-colors"
                title="Copy Transcription"
              >
                <Copy className="w-3.5 h-3.5" />
              </button>
              {onSendToCanvas && (
                <button
                  onClick={() => onSendToCanvas(transcript)}
                  className="p-1 text-blue-400 hover:text-blue-300 rounded hover:bg-slate-800 transition-colors"
                  title="Send to Canvas as Card"
                >
                  <PlusSquare className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          )}
        </div>

        <div className="flex-1 bg-[#121622] border border-slate-800/80 rounded-xl p-3 overflow-y-auto">
          {transcript ? (
            <p className="text-xs text-slate-100 font-sans leading-relaxed break-words">
              {transcript}
            </p>
          ) : (
            <p className="text-xs text-slate-500 italic">
              Spoken words appear here in real time...
            </p>
          )}
        </div>

        {/* Quick action buttons */}
        {transcript && (
          <div className="mt-2.5 flex items-center justify-between gap-2 select-none">
            {onInsertActiveField && (
              <button
                onClick={() => onInsertActiveField(transcript)}
                className="px-2.5 py-1 text-[11px] rounded bg-blue-600/20 text-blue-300 hover:bg-blue-600/30 border border-blue-500/30 flex items-center gap-1"
                title="Insert into active target field"
              >
                <CornerDownLeft className="w-3 h-3" /> Insert Active
              </button>
            )}

            {onSendToNotes && (
              <button
                onClick={() => onSendToNotes(transcript)}
                className="text-[11px] text-slate-400 hover:text-slate-200 flex items-center gap-1 py-1 ml-auto"
              >
                <span>Append to Quick Notes</span>
                <ArrowUpRight className="w-3 h-3" />
              </button>
            )}
          </div>
        )}
      </div>

      {/* Error Banner */}
      {error && (
        <div className="p-3 bg-red-950/50 border-t border-red-800/40 flex items-start gap-2 text-xs">
          <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
          <div className="flex-1">
            <p className="text-red-300 font-medium">Recognition Notice</p>
            <p className="text-[11px] text-red-400/90 leading-tight mt-0.5">{error}</p>
          </div>
          <button
            onClick={onClearError}
            className="text-[10px] text-red-300 hover:text-white underline font-mono shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}
    </div>
  );
};
