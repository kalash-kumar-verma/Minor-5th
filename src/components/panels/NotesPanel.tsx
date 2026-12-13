import React, { useState, useRef, useEffect } from 'react';
import {
  FileText,
  Plus,
  Trash2,
  Copy,
  ClipboardPaste,
  Scissors,
  Eraser,
  Send,
  Check,
  Edit3,
  FolderOpen
} from 'lucide-react';
import { NoteItem } from '../../types';

interface NotesPanelProps {
  notes: NoteItem[];
  activeNoteId: string;
  onSelectNote: (id: string) => void;
  onCreateNote: () => void;
  onDeleteNote: (id: string) => void;
  onUpdateNote: (id: string, updates: Partial<NoteItem>) => void;
  onSendToCanvas?: (title: string, content: string) => void;
}

export const NotesPanel: React.FC<NotesPanelProps> = ({
  notes,
  activeNoteId,
  onSelectNote,
  onCreateNote,
  onDeleteNote,
  onUpdateNote,
  onSendToCanvas,
}) => {
  const activeNote = notes.find((n) => n.id === activeNoteId) || notes[0];
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [copied, setCopied] = useState(false);
  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [titleInput, setTitleInput] = useState('');

  // Track cursor and selection position continuously so toolbar buttons know exact insert point
  const lastSelectionRef = useRef<{ start: number; end: number }>({ start: 0, end: 0 });

  useEffect(() => {
    if (activeNote) {
      setTitleInput(activeNote.title);
      // Reset cursor position to end of content initially
      const len = activeNote.content.length;
      lastSelectionRef.current = { start: len, end: len };
    }
  }, [activeNote?.id]);

  const updateSelectionState = () => {
    const textarea = textareaRef.current;
    if (textarea) {
      lastSelectionRef.current = {
        start: textarea.selectionStart,
        end: textarea.selectionEnd,
      };
    }
  };

  // Copy selected text or full note content if no text selected
  const handleCopy = async () => {
    if (!activeNote) return;
    const textarea = textareaRef.current;
    let textToCopy = '';

    if (textarea && textarea.selectionStart !== textarea.selectionEnd) {
      textToCopy = textarea.value.substring(textarea.selectionStart, textarea.selectionEnd);
    } else {
      textToCopy = activeNote.content;
    }

    if (!textToCopy) return;

    try {
      if ((window as any).electron?.clipboard) {
        (window as any).electron.clipboard.writeText(textToCopy);
      } else {
        await navigator.clipboard.writeText(textToCopy);
      }
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch (err) {
      console.warn('Clipboard write fallback', err);
      if (textarea) {
        textarea.focus();
        document.execCommand('copy');
      }
    }
  };

  // Cut selected text
  const handleCut = async () => {
    const textarea = textareaRef.current;
    if (!textarea || !activeNote) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    if (start === end) return;

    const textToCut = textarea.value.substring(start, end);
    try {
      if ((window as any).electron?.clipboard) {
        (window as any).electron.clipboard.writeText(textToCut);
      } else {
        await navigator.clipboard.writeText(textToCut);
      }
    } catch (_) {}

    const current = textarea.value;
    const updated = current.substring(0, start) + current.substring(end);
    onUpdateNote(activeNote.id, { content: updated, updatedAt: Date.now() });

    lastSelectionRef.current = { start, end: start };
    setTimeout(() => {
      textarea.focus();
      textarea.setSelectionRange(start, start);
    }, 10);
  };

  // Paste text EXACTLY at current cursor position or replace active selection
  const handlePaste = async () => {
    if (!activeNote) return;

    let text = '';
    try {
      if ((window as any).electron?.clipboard) {
        text = (window as any).electron.clipboard.readText();
      } else {
        text = await navigator.clipboard.readText();
      }
    } catch (err) {
      console.warn('Clipboard read error, will try browser focus paste', err);
    }

    const textarea = textareaRef.current;
    if (!textarea) return;

    // Use saved selection range
    const start = lastSelectionRef.current.start;
    const end = lastSelectionRef.current.end;
    const current = activeNote.content;

    if (text) {
      // Insert text right at cursor or replace selection
      const updated = current.substring(0, start) + text + current.substring(end);
      onUpdateNote(activeNote.id, { content: updated, updatedAt: Date.now() });

      const newPos = start + text.length;
      lastSelectionRef.current = { start: newPos, end: newPos };

      setTimeout(() => {
        textarea.focus();
        textarea.setSelectionRange(newPos, newPos);
      }, 10);
    } else {
      textarea.focus();
      document.execCommand('paste');
    }
  };

  const handleClear = () => {
    if (!activeNote) return;
    if (activeNote.content.length > 0 && window.confirm('Clear all contents of this note?')) {
      onUpdateNote(activeNote.id, { content: '', updatedAt: Date.now() });
      lastSelectionRef.current = { start: 0, end: 0 };
    }
  };

  const handleTitleSubmit = () => {
    if (activeNote && titleInput.trim()) {
      onUpdateNote(activeNote.id, { title: titleInput.trim() });
    }
    setIsEditingTitle(false);
  };

  return (
    <div className="flex flex-col h-full text-slate-200 bg-[#0d1017] select-text">
      {/* Note Tabs Bar - Clean & Minimal */}
      <div className="flex items-center gap-1 px-3 py-2 bg-[#111520] border-b border-slate-800/80 overflow-x-auto select-none">
        <div className="flex items-center gap-1.5 flex-1 overflow-x-auto py-0.5">
          {notes.map((note) => {
            const isSelected = note.id === activeNote?.id;
            return (
              <button
                key={note.id}
                onClick={() => onSelectNote(note.id)}
                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs transition-colors whitespace-nowrap shrink-0 border ${
                  isSelected
                    ? 'bg-[#181f2f] text-slate-100 border-slate-700/80 font-medium'
                    : 'text-slate-400 hover:text-slate-200 border-transparent hover:bg-slate-800/50'
                }`}
              >
                <FileText className={`w-3.5 h-3.5 ${isSelected ? 'text-blue-400' : 'text-slate-500'}`} />
                <span className="truncate max-w-[100px]">{note.title || 'Untitled'}</span>
              </button>
            );
          })}
        </div>
        <button
          onClick={onCreateNote}
          className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-md border border-slate-800 shrink-0 transition-colors"
          title="New Note"
        >
          <Plus className="w-3.5 h-3.5" />
        </button>
      </div>

      {activeNote ? (
        <div className="flex-1 flex flex-col min-h-0">
          {/* Note Header & Action Toolbar */}
          <div className="px-3 py-2 bg-[#10141e] border-b border-slate-800/80 flex items-center justify-between gap-2 select-none">
            {/* Title / Inline Rename */}
            {isEditingTitle ? (
              <div className="flex items-center gap-1 flex-1">
                <input
                  type="text"
                  value={titleInput}
                  onChange={(e) => setTitleInput(e.target.value)}
                  onBlur={handleTitleSubmit}
                  onKeyDown={(e) => {
                    e.stopPropagation();
                    if (e.key === 'Enter') handleTitleSubmit();
                  }}
                  autoFocus
                  className="bg-[#181f2f] border border-blue-500/70 text-white text-xs px-2 py-1 rounded outline-none w-full"
                />
                <button
                  onClick={handleTitleSubmit}
                  className="p-1 text-emerald-400 hover:bg-slate-800 rounded"
                >
                  <Check className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <div
                onClick={() => setIsEditingTitle(true)}
                className="flex items-center gap-1.5 text-xs font-medium text-slate-200 cursor-pointer hover:text-blue-300 transition-colors group flex-1 truncate"
                title="Click to rename note"
              >
                <span className="truncate">{activeNote.title}</span>
                <Edit3 className="w-3 h-3 text-slate-500 opacity-0 group-hover:opacity-100 transition-opacity" />
              </div>
            )}

            {/* Toolbar Buttons: Copy, Paste, Cut, Clear, To Canvas, Delete */}
            <div className="flex items-center gap-1 shrink-0">
              <button
                onClick={handleCopy}
                className="px-2 py-1 text-slate-300 hover:text-white hover:bg-slate-800 rounded transition-colors text-xs flex items-center gap-1"
                title="Copy (Ctrl + C)"
              >
                <Copy className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{copied ? 'Copied' : 'Copy'}</span>
              </button>

              <button
                onClick={handlePaste}
                className="px-2 py-1 text-slate-300 hover:text-white hover:bg-slate-800 rounded transition-colors text-xs flex items-center gap-1"
                title="Paste at cursor (Ctrl + V)"
              >
                <ClipboardPaste className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Paste</span>
              </button>

              <button
                onClick={handleCut}
                className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded transition-colors text-xs"
                title="Cut Selection (Ctrl + X)"
              >
                <Scissors className="w-3.5 h-3.5" />
              </button>

              <button
                onClick={handleClear}
                className="p-1.5 text-slate-400 hover:text-rose-400 hover:bg-slate-800 rounded transition-colors text-xs"
                title="Clear Text"
              >
                <Eraser className="w-3.5 h-3.5" />
              </button>

              {onSendToCanvas && (
                <button
                  onClick={() => onSendToCanvas(activeNote.title, activeNote.content)}
                  className="px-2 py-1 text-blue-400 hover:text-blue-300 hover:bg-blue-500/10 rounded transition-colors text-xs flex items-center gap-1 border border-blue-500/20"
                  title="Place Note on Canvas"
                >
                  <Send className="w-3 h-3" />
                  <span className="hidden md:inline">To Canvas</span>
                </button>
              )}

              {notes.length > 1 && (
                <button
                  onClick={() => onDeleteNote(activeNote.id)}
                  className="p-1.5 text-slate-500 hover:text-rose-400 hover:bg-slate-800 rounded transition-colors"
                  title="Delete Note"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Genuine Editable Writing Canvas */}
          <div className="flex-1 p-3 bg-[#0d1017] flex flex-col relative">
            <textarea
              ref={textareaRef}
              value={activeNote.content}
              onChange={(e) => {
                onUpdateNote(activeNote.id, {
                  content: e.target.value,
                  updatedAt: Date.now(),
                });
                updateSelectionState();
              }}
              onSelect={updateSelectionState}
              onKeyUp={updateSelectionState}
              onMouseUp={updateSelectionState}
              onKeyDown={(e) => {
                // Allow Voice Typing global shortcuts to bubble cleanly
                const isAltSpace = e.altKey && (e.code === 'Space' || e.key === ' ');
                const isCtrlShiftSpace = e.ctrlKey && e.shiftKey && (e.code === 'Space' || e.key === ' ');
                const isWinH = e.metaKey && (e.code === 'KeyH' || e.key === 'h' || e.key === 'H');
                if (isAltSpace || isCtrlShiftSpace || isWinH) {
                  return;
                }
                // Stop propagation for normal writing keys so canvas hotkeys never steal input
                e.stopPropagation();
              }}
              placeholder="Write your notes, search summaries, ideas, or paste clipboard text here..."
              className="flex-1 w-full h-full bg-transparent text-slate-100 text-xs sm:text-[13px] resize-none outline-none font-sans leading-relaxed p-1 placeholder:text-slate-600 border-none focus:ring-0 custom-scrollbar"
              spellCheck="false"
            />
          </div>

          {/* Footer - Minimal word count & auto-save state */}
          <div className="px-3 py-1.5 bg-[#0b0e16] border-t border-slate-800/80 flex items-center justify-between text-[11px] text-slate-500 select-none">
            <span>
              {activeNote.content.trim() ? activeNote.content.trim().split(/\s+/).length : 0} words ·{' '}
              {activeNote.content.length} characters
            </span>
            <span className="flex items-center gap-1 text-slate-400 text-[10px]">
              <Check className="w-3 h-3 text-emerald-500" /> Auto-saved
            </span>
          </div>
        </div>
      ) : (
        <div className="flex-1 flex flex-col items-center justify-center text-slate-500 p-6 text-center">
          <FolderOpen className="w-8 h-8 mb-2 text-slate-600" />
          <p className="text-xs font-medium text-slate-300">No Note Open</p>
          <button
            onClick={onCreateNote}
            className="mt-3 px-3 py-1.5 bg-blue-600 text-white rounded-md text-xs hover:bg-blue-500 transition-colors"
          >
            Create Note
          </button>
        </div>
      )}
    </div>
  );
};
