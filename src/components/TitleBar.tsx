import React, { useState } from 'react';
import { Editor } from 'tldraw';
import {
  MousePointer2,
  Hand,
  PenTool,
  Zap,
  Eraser,
  Type,
  Square,
  Circle,
  Undo2,
  Redo2,
  MoreHorizontal,
  Mic,
  Keyboard,
  Sparkles,
  Minus,
  Square as WindowSquare,
  X as WindowClose,
  Maximize2,
  PanelRightOpen,
  PanelRightClose,
  Layers,
  ChevronDown,
  Trash2,
  Copy,
  Magnet,
  Download,
  AppWindow,
  Check,
  HardDrive,
  Terminal,
  FolderArchive,
  ExternalLink,
  HelpCircle
} from 'lucide-react';
import { VoiceMode, SignalState } from '../types';

interface TitleBarProps {
  editor: Editor | null;
  activeTool: string;
  setActiveTool: (tool: string) => void;
  voiceMode: VoiceMode;
  onSetVoiceMode: (mode: VoiceMode) => void;
  signalState: SignalState;
  isListening: boolean;
  onToggleListen: () => void;
  isFocusMode: boolean;
  onToggleFocusMode: () => void;
  isRailVisible: boolean;
  onToggleRail: () => void;
  isSnapEnabled: boolean;
  onToggleSnap: () => void;
  onFitToScreen: () => void;
  onResetZoom: () => void;
  zoomLevel: number;
  onOpenSettings: () => void;
  deferredPrompt: any;
  onInstallApp: () => void;
  onLaunchWindowsVoiceTyping?: () => void;
  showWindowsModal?: boolean;
  onToggleWindowsModal?: (open: boolean) => void;
}

export const TitleBar: React.FC<TitleBarProps> = ({
  editor,
  activeTool,
  setActiveTool,
  voiceMode,
  onSetVoiceMode,
  signalState,
  isListening,
  onToggleListen,
  isFocusMode,
  onToggleFocusMode,
  isRailVisible,
  onToggleRail,
  isSnapEnabled,
  onToggleSnap,
  onFitToScreen,
  onResetZoom,
  zoomLevel,
  onOpenSettings,
  deferredPrompt,
  onInstallApp,
  onLaunchWindowsVoiceTyping,
  showWindowsModal: controlledShowModal,
  onToggleWindowsModal,
}) => {
  const [internalShowModal, setInternalShowModal] = useState(false);
  const showWindowsModal = controlledShowModal !== undefined ? controlledShowModal : internalShowModal;
  const setShowWindowsModal = onToggleWindowsModal || setInternalShowModal;
  const [showMoreMenu, setShowMoreMenu] = useState(false);
  const [showShapeMenu, setShowShapeMenu] = useState(false);
  const [copiedCommand, setCopiedCommand] = useState(false);

  const handleTool = (id: string) => {
    if (!editor) return;
    try {
      editor.setCurrentTool(id);
      setActiveTool(id);
    } catch (_) {}
  };

  const handleUndo = () => editor?.canUndo && editor.undo();
  const handleRedo = () => editor?.canRedo && editor.redo();

  const handleClearCanvas = () => {
    if (!editor) return;
    if (window.confirm('Clear all objects on the canvas?')) {
      editor.selectAll();
      const ids = editor.getSelectedShapeIds();
      if (ids.length > 0) editor.deleteShapes(ids);
    }
  };

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
    } else {
      document.exitFullscreen().catch(() => {});
    }
  };

  return (
    <header className="h-11 bg-[#0b0e16] border-b border-slate-800/80 flex items-center justify-between px-3 z-30 select-none text-xs text-slate-400 shrink-0">
      {/* LEFT: Logo & Wordmark */}
      <div className="flex items-center gap-2.5 min-w-[190px]">
        <div className="w-6 h-6 rounded-md bg-blue-600/20 border border-blue-500/30 flex items-center justify-center text-blue-400">
          <Sparkles className="w-3.5 h-3.5" />
        </div>
        <div className="flex flex-col leading-none">
          <span className="font-semibold text-slate-100 tracking-wide text-xs">
            VOCAL SEARCH
          </span>
          <span className="text-[10px] text-slate-500 font-normal mt-0.5">
            Windows AI Workspace
          </span>
        </div>
      </div>

      {/* CENTER: Floating Minimalist Canvas Toolbar */}
      <div className="flex items-center gap-0.5 bg-[#121622] px-1.5 py-1 rounded-lg border border-slate-800/70 shadow-sm">
        {/* Select */}
        <button
          onClick={() => handleTool('select')}
          className={`p-1.5 rounded-md transition-colors ${
            activeTool === 'select'
              ? 'bg-slate-700/80 text-white font-medium shadow-sm'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
          }`}
          title="Select & Move (V)"
        >
          <MousePointer2 className="w-3.5 h-3.5" />
        </button>

        {/* Hand / Pan */}
        <button
          onClick={() => handleTool('hand')}
          className={`p-1.5 rounded-md transition-colors ${
            activeTool === 'hand'
              ? 'bg-slate-700/80 text-white font-medium shadow-sm'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
          }`}
          title="Hand / Pan (H)"
        >
          <Hand className="w-3.5 h-3.5" />
        </button>

        <div className="w-px h-3.5 bg-slate-800 mx-1" />

        {/* Pen */}
        <button
          onClick={() => handleTool('draw')}
          className={`p-1.5 rounded-md transition-colors ${
            activeTool === 'draw'
              ? 'bg-blue-600 text-white shadow-sm'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
          }`}
          title="Pen (D)"
        >
          <PenTool className="w-3.5 h-3.5" />
        </button>

        {/* Laser */}
        <button
          onClick={() => handleTool('laser')}
          className={`p-1.5 rounded-md transition-colors ${
            activeTool === 'laser'
              ? 'bg-amber-600 text-white shadow-sm'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
          }`}
          title="Laser Pointer (temporary guide)"
        >
          <Zap className="w-3.5 h-3.5" />
        </button>

        {/* Eraser */}
        <button
          onClick={() => handleTool('eraser')}
          className={`p-1.5 rounded-md transition-colors ${
            activeTool === 'eraser'
              ? 'bg-rose-600 text-white shadow-sm'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
          }`}
          title="Eraser (E)"
        >
          <Eraser className="w-3.5 h-3.5" />
        </button>

        <div className="w-px h-3.5 bg-slate-800 mx-1" />

        {/* Text */}
        <button
          onClick={() => handleTool('text')}
          className={`p-1.5 rounded-md transition-colors ${
            activeTool === 'text'
              ? 'bg-blue-600 text-white shadow-sm'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
          }`}
          title="Editable Text (T) - Click canvas to type"
        >
          <Type className="w-3.5 h-3.5" />
        </button>

        {/* Shape */}
        <div className="relative">
          <button
            onClick={() => {
              handleTool('geo');
              setShowShapeMenu(!showShapeMenu);
            }}
            className={`p-1.5 rounded-md transition-colors flex items-center gap-0.5 ${
              activeTool === 'geo'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
            }`}
            title="Shapes (R)"
          >
            <Square className="w-3.5 h-3.5" />
            <ChevronDown className="w-2.5 h-2.5 opacity-60" />
          </button>
          {showShapeMenu && (
            <div className="absolute top-full left-0 mt-1.5 bg-[#141824] border border-slate-800 rounded-lg shadow-xl py-1 z-50 min-w-[120px]">
              <button
                onClick={() => {
                  editor?.setCurrentTool('geo');
                  setActiveTool('geo');
                  setShowShapeMenu(false);
                }}
                className="w-full px-2.5 py-1.5 text-left text-xs text-slate-300 hover:bg-slate-800 flex items-center gap-2"
              >
                <Square className="w-3.5 h-3.5 text-blue-400" /> Rectangle
              </button>
              <button
                onClick={() => {
                  editor?.setCurrentTool('geo');
                  setActiveTool('geo');
                  setShowShapeMenu(false);
                }}
                className="w-full px-2.5 py-1.5 text-left text-xs text-slate-300 hover:bg-slate-800 flex items-center gap-2"
              >
                <Circle className="w-3.5 h-3.5 text-emerald-400" /> Circle
              </button>
            </div>
          )}
        </div>

        <div className="w-px h-3.5 bg-slate-800 mx-1" />

        {/* Undo & Redo */}
        <button
          onClick={handleUndo}
          className="p-1.5 text-slate-400 hover:text-slate-200 hover:bg-slate-800/60 rounded-md transition-colors"
          title="Undo (Ctrl + Z)"
        >
          <Undo2 className="w-3.5 h-3.5" />
        </button>
        <button
          onClick={handleRedo}
          className="p-1.5 text-slate-400 hover:text-slate-200 hover:bg-slate-800/60 rounded-md transition-colors"
          title="Redo (Ctrl + Shift + Z)"
        >
          <Redo2 className="w-3.5 h-3.5" />
        </button>

        {/* More Options (⋯) */}
        <div className="relative">
          <button
            onClick={() => setShowMoreMenu(!showMoreMenu)}
            className="p-1.5 text-slate-400 hover:text-slate-200 hover:bg-slate-800/60 rounded-md transition-colors"
            title="More Canvas Actions"
          >
            <MoreHorizontal className="w-3.5 h-3.5" />
          </button>
          {showMoreMenu && (
            <div className="absolute top-full left-0 mt-1.5 bg-[#141824] border border-slate-800 rounded-lg shadow-xl py-1 z-50 min-w-[160px] text-xs">
              <button
                onClick={() => {
                  onFitToScreen();
                  setShowMoreMenu(false);
                }}
                className="w-full px-3 py-1.5 text-left text-slate-300 hover:bg-slate-800 flex items-center justify-between"
              >
                <span>Fit to Screen</span>
                <span className="text-[10px] text-slate-500 font-mono">Shift+1</span>
              </button>
              <button
                onClick={() => {
                  onResetZoom();
                  setShowMoreMenu(false);
                }}
                className="w-full px-3 py-1.5 text-left text-slate-300 hover:bg-slate-800 flex items-center justify-between"
              >
                <span>Reset Zoom</span>
                <span className="text-[10px] text-slate-500 font-mono">100%</span>
              </button>
              <button
                onClick={() => {
                  onToggleSnap();
                  setShowMoreMenu(false);
                }}
                className="w-full px-3 py-1.5 text-left text-slate-300 hover:bg-slate-800 flex items-center justify-between"
              >
                <span>Magnetic Snapping</span>
                <span className="text-[10px] text-slate-500 font-mono">{isSnapEnabled ? 'ON' : 'OFF'}</span>
              </button>
              <div className="w-full h-px bg-slate-800 my-1" />
              <button
                onClick={() => {
                  handleClearCanvas();
                  setShowMoreMenu(false);
                }}
                className="w-full px-3 py-1.5 text-left text-rose-400 hover:bg-rose-500/10 flex items-center gap-1.5"
              >
                <Trash2 className="w-3 h-3" />
                <span>Clear Canvas</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* RIGHT: Voice Mode Switcher, Focus Mode, Settings & Windows Controls */}
      <div className="flex items-center gap-2">
        {/* Voice Mode Selector: Voice Search vs System Voice Typing */}
        <div className="flex items-center bg-[#121622] p-0.5 rounded-lg border border-slate-800/80 text-[11px]">
          <button
            onClick={() => onSetVoiceMode('search')}
            className={`px-2 py-1 rounded-md transition-colors flex items-center gap-1 ${
              voiceMode === 'search'
                ? 'bg-slate-700/80 text-white font-medium shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
            title="Voice Search Mode: Speak to search browser (Ctrl+Shift)"
          >
            <Mic className="w-3 h-3 text-cyan-400" />
            <span className="hidden sm:inline">Search</span>
          </button>
          <button
            onClick={() => onSetVoiceMode('typing')}
            className={`px-2 py-1 rounded-md transition-colors flex items-center gap-1 ${
              voiceMode === 'typing'
                ? 'bg-slate-700/80 text-white font-medium shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
            title="System-Wide Voice Typing: Speak to type into any active Windows text field (Ctrl+Shift+Space)"
          >
            <Keyboard className="w-3 h-3 text-indigo-400" />
            <span className="hidden sm:inline">Voice Typing</span>
          </button>
        </div>

        {/* Windows Native Win + H Voice Typing Button */}
        {onLaunchWindowsVoiceTyping && (
          <button
            onClick={onLaunchWindowsVoiceTyping}
            className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-gradient-to-r from-blue-600/20 to-indigo-600/20 hover:from-blue-600/35 hover:to-indigo-600/35 text-blue-200 hover:text-white border border-blue-500/40 transition-all flex items-center gap-1.5 shadow-sm"
            title="Launch Windows 10/11 Native Voice Typing (Win + H)"
          >
            <span className="text-[12px]">🪟</span>
            <span className="hidden sm:inline">Win + H</span>
            <span className="text-[9px] font-mono px-1 py-0.2 rounded bg-blue-900/60 text-blue-300 border border-blue-500/30">
              Voice Typing
            </span>
          </button>
        )}

        {/* Voice Trigger Button */}
        <button
          onClick={onToggleListen}
          className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-colors flex items-center gap-1.5 ${
            isListening
              ? 'bg-rose-600 text-white animate-pulse shadow-sm'
              : 'bg-blue-600/15 hover:bg-blue-600/25 text-blue-300 border border-blue-500/30'
          }`}
          title={voiceMode === 'typing' ? 'Start Voice Typing' : 'Start Voice Search'}
        >
          <Mic className={`w-3.5 h-3.5 ${isListening ? 'animate-bounce text-white' : 'text-blue-400'}`} />
          <span className="text-[11px] font-medium hidden md:inline">
            {isListening ? 'Listening...' : voiceMode === 'typing' ? 'Dictate' : 'Speak'}
          </span>
        </button>

        {/* Focus Mode Toggle */}
        <button
          onClick={onToggleFocusMode}
          className={`p-1.5 rounded-md transition-colors ${
            isFocusMode
              ? 'bg-blue-600/20 text-blue-400 border border-blue-500/30'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
          }`}
          title="Focus Mode (Ctrl + Shift + F): Maximize canvas space"
        >
          <Maximize2 className="w-3.5 h-3.5" />
        </button>

        {/* Utility Rail Toggle */}
        <button
          onClick={onToggleRail}
          className={`p-1.5 rounded-md transition-colors ${
            isRailVisible
              ? 'text-slate-300 hover:bg-slate-800'
              : 'text-slate-500 hover:text-slate-300 hover:bg-slate-800'
          }`}
          title={isRailVisible ? 'Hide Utility Rail' : 'Show Utility Rail'}
        >
          {isRailVisible ? <PanelRightClose className="w-3.5 h-3.5" /> : <PanelRightOpen className="w-3.5 h-3.5" />}
        </button>

        {/* Install desktop app if available (PWA) */}
        {deferredPrompt && (
          <button
            onClick={onInstallApp}
            className="p-1.5 text-emerald-400 hover:bg-emerald-500/10 rounded-md transition-colors"
            title="Install Windows App"
          >
            <Download className="w-3.5 h-3.5" />
          </button>
        )}

        {/* Windows Standard Window Controls: Minimize, Maximize, Close */}
        <div className="flex items-center gap-0.5 border-l border-slate-800 pl-1.5 ml-1">
          <button
            onClick={() => {
              if ((window as any).electron?.ipcRenderer) {
                (window as any).electron.ipcRenderer.send('window-minimize');
              }
            }}
            className="w-6 h-6 flex items-center justify-center text-slate-400 hover:text-slate-200 hover:bg-slate-800 rounded transition-colors"
            title="Minimize"
          >
            <Minus className="w-3 h-3" />
          </button>
          <button
            onClick={toggleFullscreen}
            className="w-6 h-6 flex items-center justify-center text-slate-400 hover:text-slate-200 hover:bg-slate-800 rounded transition-colors"
            title="Maximize"
          >
            <WindowSquare className="w-2.5 h-2.5" />
          </button>
          <button
            onClick={() => {
              if ((window as any).electron?.ipcRenderer) {
                (window as any).electron.ipcRenderer.send('window-close');
              }
            }}
            className="w-6 h-6 flex items-center justify-center text-slate-400 hover:text-white hover:bg-rose-600 rounded transition-colors"
            title="Close"
          >
            <WindowClose className="w-3 h-3" />
          </button>
        </div>
      </div>

      {/* Windows PC App (.exe) & Installer Modal */}
      {showWindowsModal && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#10141f] border border-slate-750 rounded-2xl shadow-2xl max-w-xl w-full p-5 flex flex-col gap-4 text-slate-200 animate-in fade-in zoom-in-95 max-h-[90vh] overflow-y-auto">
            {/* Header */}
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-blue-600/20 border border-blue-500/30 flex items-center justify-center text-blue-400 shadow-inner">
                  <AppWindow className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-semibold text-white">VocalSearch Agent — Windows PC Installer</h3>
                    <span className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                      v1.0.0 Ready
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400">Native Windows App • Voice Search • System-Wide Voice Typing • Pre-Configured Permissions</p>
                </div>
              </div>
              <button
                onClick={() => setShowWindowsModal(false)}
                className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
              >
                <WindowClose className="w-4 h-4" />
              </button>
            </div>

            {/* Direct Download Options */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {/* Option 1: 1-Click Installer Package */}
              <div className="flex flex-col justify-between p-3.5 rounded-xl bg-gradient-to-b from-blue-950/40 to-slate-900/80 border border-blue-500/30 hover:border-blue-500/50 transition-all">
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-xs font-semibold text-blue-300 flex items-center gap-1.5">
                      <FolderArchive className="w-3.5 h-3.5" /> 1-Click Windows Installer
                    </span>
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-blue-500/20 text-blue-300 font-mono">173 MB</span>
                  </div>
                  <p className="text-[11px] text-slate-300 leading-relaxed mb-3">
                    Includes <b>Setup.bat</b> installer + full <b>VocalSearch Agent.exe</b> application.
                  </p>
                  <ul className="text-[10px] space-y-1 text-slate-400 mb-3">
                    <li className="flex items-center gap-1.5">
                      <Check className="w-3 h-3 text-emerald-400 shrink-0" />
                      <span>Creates Desktop & Start Menu shortcuts</span>
                    </li>
                    <li className="flex items-center gap-1.5">
                      <Check className="w-3 h-3 text-emerald-400 shrink-0" />
                      <span>Pre-grants Windows mic & hotkey permissions</span>
                    </li>
                    <li className="flex items-center gap-1.5">
                      <Check className="w-3 h-3 text-emerald-400 shrink-0" />
                      <span>Installs to LocalAppData with clean uninstaller</span>
                    </li>
                  </ul>
                </div>
                <a
                  href="/downloads/VocalSearch-Agent-Windows-Installer.zip"
                  download="VocalSearch-Agent-Windows-Installer.zip"
                  className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-medium text-xs shadow-md shadow-blue-600/30 transition-all"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download Installer (.zip)</span>
                </a>
              </div>

              {/* Option 2: Portable Standalone App */}
              <div className="flex flex-col justify-between p-3.5 rounded-xl bg-slate-900/80 border border-slate-800 hover:border-slate-700 transition-all">
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-xs font-semibold text-slate-200 flex items-center gap-1.5">
                      <HardDrive className="w-3.5 h-3.5 text-slate-400" /> Portable Edition
                    </span>
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-400 font-mono">173 MB</span>
                  </div>
                  <p className="text-[11px] text-slate-300 leading-relaxed mb-3">
                    Zero installation needed. Extract and double-click <b>VocalSearch Agent.exe</b> to run directly!
                  </p>
                  <ul className="text-[10px] space-y-1 text-slate-400 mb-3">
                    <li className="flex items-center gap-1.5">
                      <Check className="w-3 h-3 text-emerald-400 shrink-0" />
                      <span>Instant run — no admin rights required</span>
                    </li>
                    <li className="flex items-center gap-1.5">
                      <Check className="w-3 h-3 text-emerald-400 shrink-0" />
                      <span>Self-contained standalone executable</span>
                    </li>
                    <li className="flex items-center gap-1.5">
                      <Check className="w-3 h-3 text-emerald-400 shrink-0" />
                      <span>Works on USB drives & any Windows PC</span>
                    </li>
                  </ul>
                </div>
                <a
                  href="/downloads/VocalSearch-Agent-Windows-x64.zip"
                  download="VocalSearch-Agent-Windows-x64.zip"
                  className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-lg bg-slate-800 hover:bg-slate-750 text-slate-200 hover:text-white font-medium text-xs border border-slate-700 transition-colors"
                >
                  <HardDrive className="w-3.5 h-3.5 text-slate-400" />
                  <span>Download Portable (.zip)</span>
                </a>
              </div>
            </div>

            {/* Option 3: PowerShell 1-Click Auto Install Command */}
            <div className="flex flex-col gap-1.5 p-3 rounded-xl bg-[#0c1017] border border-slate-800">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold text-slate-300 flex items-center gap-1.5">
                  <Terminal className="w-3.5 h-3.5 text-amber-400" />
                  1-Click Windows PowerShell Install Command
                </span>
                <span className="text-[10px] text-slate-500">Run in PowerShell / Terminal</span>
              </div>
              <div className="flex items-center gap-2 bg-black/60 p-2 rounded-lg border border-slate-800/80">
                <code className="text-[11px] text-emerald-400 font-mono truncate flex-1 select-all">
                  irm {typeof window !== 'undefined' ? window.location.origin : 'https://vocalsearch.app'}/install.ps1 | iex
                </code>
                <button
                  onClick={() => {
                    const cmd = `irm ${window.location.origin}/install.ps1 | iex`;
                    navigator.clipboard.writeText(cmd);
                    setCopiedCommand(true);
                    setTimeout(() => setCopiedCommand(false), 2500);
                  }}
                  className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-medium transition-colors shrink-0 flex items-center gap-1"
                >
                  {copiedCommand ? (
                    <>
                      <Check className="w-3 h-3 text-emerald-400" />
                      <span className="text-emerald-400">Copied!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3 h-3 text-slate-400" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              </div>
              <p className="text-[10px] text-slate-500">
                PowerShell will automatically download the installer package, configure shortcuts on your Desktop & Start Menu, and launch VocalSearch Agent!
              </p>
            </div>

            {/* Pre-configured permissions status */}
            <div className="flex flex-col gap-2 bg-[#141926] p-3 rounded-xl border border-slate-800">
              <span className="text-xs font-semibold text-slate-200 flex items-center gap-1.5">
                <Check className="w-3.5 h-3.5 text-emerald-400" />
                Pre-Approved Permissions (No Config Needed):
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-3 gap-y-1.5 text-[11px] text-slate-300">
                <div className="flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0" />
                  <span><b>Microphone & Speech API:</b> Auto-granted</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0" />
                  <span><b>Global Shortcut:</b> Ctrl + Shift + Space</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0" />
                  <span><b>System Voice Typing:</b> Injects in Chrome, Word, etc.</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0" />
                  <span><b>System Tray:</b> Minimizes to background</span>
                </div>
              </div>
            </div>

            {/* Step-by-Step: Where is the app after downloading? */}
            <div className="flex flex-col gap-2 bg-gradient-to-r from-blue-950/40 to-slate-900/60 p-3.5 rounded-xl border border-blue-500/30">
              <span className="text-xs font-semibold text-blue-200 flex items-center gap-1.5">
                <HelpCircle className="w-4 h-4 text-blue-400" />
                Where is the app after downloading? (Quick 4-Step Guide):
              </span>
              <ol className="text-[11px] text-slate-300 space-y-1.5 list-decimal list-inside pl-0.5">
                <li>Check your Windows <b>Downloads</b> folder for <span className="font-mono text-blue-300 bg-blue-950/60 px-1.5 py-0.5 rounded border border-blue-500/30">VocalSearch-Agent-Windows-Installer.zip</span></li>
                <li>Right-click the downloaded zip file and select <b>"Extract All..."</b></li>
                <li>Open the extracted folder and double-click <b>Setup.bat</b> (creates Desktop and Start Menu shortcuts) or double-click <b>VocalSearch Agent.exe</b></li>
                <li>Once running, press <b>Win + H</b> or <b>Alt + Space</b> anytime while inside ANY app (ChatGPT, Word, Chrome, Notepad) to voice type immediately!</li>
              </ol>
            </div>

            {/* Footer */}
            <div className="flex items-center justify-between pt-1 border-t border-slate-800 text-xs">
              <span className="text-[11px] text-slate-500 font-mono">
                Target: Windows 10 / 11 (64-bit Architecture)
              </span>
              <button
                onClick={() => setShowWindowsModal(false)}
                className="px-4 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white font-medium transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </header>
  );
};
