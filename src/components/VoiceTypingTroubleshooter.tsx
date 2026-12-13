import React from 'react';
import {
  AlertCircle,
  Mic,
  Sparkles,
  Play,
  Download,
  X,
  RefreshCw,
  AppWindow,
  CheckCircle2,
  HelpCircle
} from 'lucide-react';

interface VoiceTypingTroubleshooterProps {
  error: string | null;
  onDismiss: () => void;
  onRetryMic: () => void;
  onSimulateDictation: () => void;
  onLaunchWindowsVoiceTyping: () => void;
  onOpenWindowsAppModal: () => void;
}

export const VoiceTypingTroubleshooter: React.FC<VoiceTypingTroubleshooterProps> = ({
  error,
  onDismiss,
  onRetryMic,
  onSimulateDictation,
  onLaunchWindowsVoiceTyping,
  onOpenWindowsAppModal,
}) => {
  if (!error) return null;

  return (
    <div className="fixed bottom-10 right-6 z-50 max-w-md w-full animate-in fade-in slide-in-from-bottom-5 pointer-events-auto">
      <div className="bg-[#121626]/98 backdrop-blur-2xl border border-amber-500/50 rounded-2xl shadow-2xl shadow-black/80 p-4 text-slate-200">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-slate-800 pb-3 mb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400 shrink-0">
              <AlertCircle className="w-4 h-4" />
            </div>
            <div>
              <h4 className="text-xs font-semibold text-white">Voice Typing Resolution Assistant</h4>
              <p className="text-[11px] text-amber-300/90 leading-tight mt-0.5">{error}</p>
            </div>
          </div>
          <button
            onClick={onDismiss}
            className="p-1 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors shrink-0"
            title="Dismiss notice"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 1-Click Solutions */}
        <p className="text-[11px] text-slate-400 mb-2">Choose how you'd like to proceed:</p>

        <div className="space-y-1.5">
          {/* Option 1: Native Windows Win + H */}
          <button
            onClick={onLaunchWindowsVoiceTyping}
            className="w-full flex items-center justify-between p-2 rounded-xl bg-gradient-to-r from-blue-900/40 to-indigo-900/40 hover:from-blue-900/70 hover:to-indigo-900/70 border border-blue-500/40 text-left transition-all"
          >
            <div className="flex items-center gap-2">
              <span className="text-sm">🪟</span>
              <div>
                <p className="text-xs font-semibold text-blue-200">Windows Native Voice Typing (Win + H)</p>
                <p className="text-[10px] text-slate-400">Works in any app without browser speech restrictions</p>
              </div>
            </div>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-blue-500/20 text-blue-300 border border-blue-500/30">
              Win + H
            </span>
          </button>

          {/* Option 2: Test Sample Voice Dictation */}
          <button
            onClick={onSimulateDictation}
            className="w-full flex items-center justify-between p-2 rounded-xl bg-slate-900/70 hover:bg-slate-850 border border-slate-750 text-left transition-all"
          >
            <div className="flex items-center gap-2">
              <Play className="w-4 h-4 text-emerald-400 shrink-0" />
              <div>
                <p className="text-xs font-medium text-slate-200">Test Voice Typing (Sample Speech)</p>
                <p className="text-[10px] text-slate-400">Types into active field with auto-punctuation immediately</p>
              </div>
            </div>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
              Test
            </span>
          </button>

          {/* Option 3: Retry Microphone */}
          <button
            onClick={onRetryMic}
            className="w-full flex items-center justify-between p-2 rounded-xl bg-slate-900/70 hover:bg-slate-850 border border-slate-750 text-left transition-all"
          >
            <div className="flex items-center gap-2">
              <RefreshCw className="w-4 h-4 text-cyan-400 shrink-0" />
              <div>
                <p className="text-xs font-medium text-slate-200">Grant Microphone & Retry</p>
                <p className="text-[10px] text-slate-400">Prompt browser for microphone access</p>
              </div>
            </div>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-cyan-500/20 text-cyan-300 border border-cyan-500/30">
              Retry
            </span>
          </button>

          {/* Option 4: Windows Desktop App */}
          <button
            onClick={onOpenWindowsAppModal}
            className="w-full flex items-center justify-between p-2 rounded-xl bg-slate-900/70 hover:bg-slate-850 border border-slate-750 text-left transition-all"
          >
            <div className="flex items-center gap-2">
              <Download className="w-4 h-4 text-purple-400 shrink-0" />
              <div>
                <p className="text-xs font-medium text-slate-200">Download Windows PC App (.exe)</p>
                <p className="text-[10px] text-slate-400">Pre-configured permissions & system-wide global shortcuts</p>
              </div>
            </div>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-purple-500/20 text-purple-300 border border-purple-500/30">
              .EXE
            </span>
          </button>
        </div>

        {/* Footer Dismiss */}
        <div className="mt-3 pt-2.5 border-t border-slate-800 flex items-center justify-between text-[11px]">
          <span className="text-slate-500">Need help? Press Win + H on your keyboard</span>
          <button
            onClick={onDismiss}
            className="text-slate-400 hover:text-white underline font-mono text-[10px]"
          >
            Dismiss
          </button>
        </div>
      </div>
    </div>
  );
};
