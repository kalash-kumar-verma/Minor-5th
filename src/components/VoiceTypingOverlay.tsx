import React, { useState } from 'react';
import {
  Mic,
  CheckCircle2,
  AlertCircle,
  Copy,
  CornerDownLeft,
  X,
  Sparkles,
  Volume2,
  Wand2,
  SendHorizontal
} from 'lucide-react';
import { VoiceTypingStatus } from '../types';

interface VoiceTypingOverlayProps {
  status: VoiceTypingStatus;
  transcript: string;
  targetApp: string;
  hasTextField: boolean;
  onCancel: () => void;
  onInsertNow: (textOverride?: string) => void;
  onCopyTranscript: () => void;
  onSimulateDictation?: (text: string) => void;
  errorMessage?: string | null;
}

export const VoiceTypingOverlay: React.FC<VoiceTypingOverlayProps> = ({
  status,
  transcript,
  targetApp,
  hasTextField,
  onCancel,
  onInsertNow,
  onCopyTranscript,
  onSimulateDictation,
  errorMessage,
}) => {
  const [manualInput, setManualInput] = useState('');

  if (status === 'idle') return null;

  const currentText = transcript || manualInput;

  const handleQuickPrompt = (sampleText: string) => {
    if (onSimulateDictation) {
      onSimulateDictation(sampleText);
    } else {
      setManualInput(sampleText);
      onInsertNow(sampleText);
    }
  };

  return (
    <div className="fixed bottom-14 left-1/2 -translate-x-1/2 z-50 pointer-events-auto">
      <div className="bg-[#101420]/95 backdrop-blur-2xl border border-indigo-500/40 shadow-2xl shadow-indigo-950/50 rounded-2xl p-3.5 min-w-[360px] max-w-[500px] w-[90vw] md:w-[480px] flex flex-col gap-3 transition-all duration-200 animate-in fade-in slide-in-from-bottom-4">
        {/* Header bar */}
        <div className="flex items-center justify-between text-xs">
          <div className="flex items-center gap-2">
            <span className="relative flex h-2.5 w-2.5">
              {status === 'listening' ? (
                <>
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyan-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-cyan-500" />
                </>
              ) : status === 'inserted' ? (
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500" />
              ) : (
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-indigo-500" />
              )}
            </span>

            <div className="flex items-center gap-1.5">
              <span className="font-semibold text-slate-100 text-xs tracking-wide flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
                Global Voice Prompt
              </span>
              <span className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-indigo-900/40 text-indigo-300 border border-indigo-500/30">
                Alt+Space
              </span>
            </div>
          </div>

          {/* Target App Badge */}
          <div className="flex items-center gap-1 bg-slate-900/80 px-2 py-0.5 rounded-full border border-slate-750 text-[10px] text-slate-300 font-medium">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
            <span className="truncate max-w-[130px]">
              {targetApp || 'Focused Text Box'}
            </span>
          </div>
        </div>

        {/* Live Audio Visualizer bars when listening */}
        {status === 'listening' && (
          <div className="flex items-center justify-center gap-1 py-1">
            <div className="w-1 h-3 bg-cyan-400 rounded-full animate-pulse" />
            <div className="w-1 h-5 bg-blue-400 rounded-full animate-pulse delay-75" />
            <div className="w-1 h-7 bg-indigo-400 rounded-full animate-pulse delay-150" />
            <div className="w-1 h-4 bg-cyan-300 rounded-full animate-pulse delay-100" />
            <div className="w-1 h-6 bg-indigo-300 rounded-full animate-pulse delay-200" />
            <div className="w-1 h-3 bg-blue-500 rounded-full animate-pulse" />
          </div>
        )}

        {/* Live Transcription Box */}
        <div className="bg-[#090c14] border border-slate-800 rounded-xl p-3 min-h-[60px] max-h-[140px] overflow-y-auto flex flex-col justify-center">
          {status === 'inserted' ? (
            <div className="flex items-center gap-2 text-emerald-400 text-xs py-1">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span className="font-medium">
                Pasted & inserted into text box successfully!
              </span>
            </div>
          ) : errorMessage ? (
            <div className="flex items-start gap-2 text-amber-400 text-xs py-1">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <div>
                <p className="font-medium">{errorMessage}</p>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  You can click a sample prompt below or type manually to test!
                </p>
              </div>
            </div>
          ) : currentText ? (
            <p className="text-xs text-slate-100 font-normal leading-relaxed break-words">
              "{currentText}"
            </p>
          ) : (
            <div className="flex items-center gap-2 text-slate-400 text-xs">
              <Mic className="w-3.5 h-3.5 text-cyan-400 animate-pulse" />
              <p className="italic">
                Speak now... Your voice will be typed directly into the active text box!
              </p>
            </div>
          )}
        </div>

        {/* Quick Test Prompt Chips (Zero-Friction testing) */}
        {status !== 'inserted' && (
          <div className="flex flex-col gap-1.5 pt-0.5">
            <span className="text-[10px] text-slate-500 flex items-center gap-1">
              <Wand2 className="w-3 h-3 text-indigo-400" />
              Quick test prompts (Click to dictate into text box):
            </span>
            <div className="flex flex-wrap gap-1.5">
              {[
                'Draft a response to this email',
                'Explain how this code works',
                'Summarize the key points',
                'Write a prompt for ChatGPT',
              ].map((sample) => (
                <button
                  key={sample}
                  onClick={() => handleQuickPrompt(sample)}
                  className="px-2 py-0.5 rounded-md text-[10px] bg-[#161c2d] hover:bg-[#1e273e] text-slate-300 hover:text-white border border-slate-750 transition-colors"
                >
                  "{sample}"
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Bottom Actions Bar */}
        <div className="flex items-center justify-between pt-1 border-t border-slate-800/80 text-[11px] text-slate-400">
          <span className="text-[10px] text-slate-500">
            Esc to close • Alt+Space or Ctrl+Shift+Space to toggle
          </span>

          <div className="flex items-center gap-1.5">
            {currentText && status !== 'inserted' && (
              <>
                <button
                  onClick={onCopyTranscript}
                  className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors text-[10px] flex items-center gap-1"
                  title="Copy to clipboard"
                >
                  <Copy className="w-3 h-3" /> Copy
                </button>
                <button
                  onClick={() => onInsertNow(currentText)}
                  className="px-3 py-1 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-medium transition-all text-[11px] flex items-center gap-1.5 shadow-md shadow-blue-600/30"
                  title="Insert into active target"
                >
                  <CornerDownLeft className="w-3.5 h-3.5" />
                  <span>Insert into Text Box</span>
                </button>
              </>
            )}
            <button
              onClick={onCancel}
              className="px-2 py-1 rounded text-slate-400 hover:text-slate-200 hover:bg-slate-800/60 transition-colors text-[10px]"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
