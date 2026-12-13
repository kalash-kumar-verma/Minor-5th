import React from 'react';
import { Mic, Keyboard, Magnet, ZoomIn, ZoomOut } from 'lucide-react';
import { SignalState, VoiceMode } from '../types';

interface StatusBarProps {
  signalState: SignalState;
  isListening: boolean;
  voiceMode: VoiceMode;
  selectedDeviceLabel: string;
  lastSearch: string | null;
  zoomLevel: number;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onResetZoom: () => void;
  isSnapEnabled: boolean;
  onToggleSnap: () => void;
  isFocused: boolean;
}

export const StatusBar: React.FC<StatusBarProps> = ({
  signalState,
  isListening,
  voiceMode,
  selectedDeviceLabel,
  lastSearch,
  zoomLevel,
  onZoomIn,
  onZoomOut,
  onResetZoom,
  isSnapEnabled,
  onToggleSnap,
  isFocused,
}) => {
  return (
    <footer className="h-6 bg-[#090c13] border-t border-slate-800/80 px-3 flex items-center justify-between text-[11px] text-slate-400 select-none shrink-0 z-30 font-mono">
      {/* Left zone: Connection status & Voice Engine status */}
      <div className="flex items-center gap-2.5">
        <div className="flex items-center gap-1.5">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shadow-[0_0_6px_rgba(16,185,129,0.5)]" />
          <span className="text-slate-300">Connected</span>
        </div>

        <span className="text-slate-700">·</span>

        <div className="flex items-center gap-1.5">
          {voiceMode === 'typing' ? (
            <Keyboard className="w-3 h-3 text-indigo-400" />
          ) : (
            <Mic className={`w-3 h-3 ${isListening ? 'text-rose-400 animate-pulse' : 'text-blue-400'}`} />
          )}
          <span className={isListening ? 'text-rose-300 font-medium' : 'text-slate-300'}>
            {isListening
              ? voiceMode === 'typing'
                ? 'Voice Typing Active'
                : 'Listening...'
              : voiceMode === 'typing'
              ? 'Voice Typing'
              : 'Voice Search'}
          </span>
        </div>

        <span className="text-slate-700 hidden sm:inline">·</span>

        <span className="text-slate-500 truncate max-w-[150px] hidden sm:inline">
          {selectedDeviceLabel || 'Default Microphone'}
        </span>
      </div>

      {/* Center: Activity ticker */}
      <div className="hidden md:flex items-center gap-1.5 truncate max-w-[340px] text-slate-400">
        {lastSearch ? (
          <span className="truncate">
            <span className="text-slate-500">Last:</span>{' '}
            <span className="text-slate-300 font-sans">"{lastSearch}"</span>
          </span>
        ) : (
          <span className="text-slate-600 text-[10px]">
            {voiceMode === 'typing' ? 'Ctrl+Shift+Space to Dictate' : 'Ctrl+Shift to Voice Search'}
          </span>
        )}
      </div>

      {/* Right zone: Snap & Zoom controls */}
      <div className="flex items-center gap-3">
        <button
          onClick={onToggleSnap}
          className={`flex items-center gap-1 px-1.5 py-0.5 rounded transition-colors ${
            isSnapEnabled ? 'text-blue-400 hover:text-blue-300' : 'text-slate-500 hover:text-slate-300'
          }`}
          title={`Magnetic Snapping: ${isSnapEnabled ? 'ON' : 'OFF'}`}
        >
          <Magnet className="w-2.5 h-2.5" />
          <span className="text-[10px]">{isSnapEnabled ? 'Snap' : 'Free'}</span>
        </button>

        <span className="text-slate-700">·</span>

        <div className="flex items-center gap-1">
          <button
            onClick={onZoomOut}
            className="p-0.5 text-slate-400 hover:text-white rounded hover:bg-slate-800 transition-colors"
            title="Zoom Out"
          >
            <ZoomOut className="w-3 h-3" />
          </button>

          <button
            onClick={onResetZoom}
            className="px-1 text-slate-300 hover:text-white font-medium hover:bg-slate-800 rounded transition-colors"
            title="Reset Zoom to 100%"
          >
            {Math.round(zoomLevel * 100)}%
          </button>

          <button
            onClick={onZoomIn}
            className="p-0.5 text-slate-400 hover:text-white rounded hover:bg-slate-800 transition-colors"
            title="Zoom In"
          >
            <ZoomIn className="w-3 h-3" />
          </button>
        </div>
      </div>
    </footer>
  );
};
