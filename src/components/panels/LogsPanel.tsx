import React from 'react';
import { Clock, Globe, Keyboard, ExternalLink, Copy, PlusSquare, Trash2, ArrowUpRight } from 'lucide-react';
import { SearchLogItem } from '../../types';

interface LogsPanelProps {
  logs: SearchLogItem[];
  onClearLogs: () => void;
  onReSearch: (query: string) => void;
  onSendToCanvas?: (query: string) => void;
  onSendToNotes?: (query: string) => void;
}

export const LogsPanel: React.FC<LogsPanelProps> = ({
  logs,
  onClearLogs,
  onReSearch,
  onSendToCanvas,
  onSendToNotes,
}) => {
  const [copiedId, setCopiedId] = React.useState<string | null>(null);

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1800);
  };

  const formatTime = (ts: number) => {
    const d = new Date(ts);
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div className="flex flex-col h-full text-slate-200 bg-[#0d1017] select-none">
      {/* Header */}
      <div className="p-3 border-b border-slate-800/80 flex items-center justify-between bg-[#10141f]">
        <div>
          <h3 className="text-xs font-semibold text-slate-100 tracking-wide flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-blue-400" />
            Activity & History
          </h3>
          <p className="text-[11px] text-slate-400 mt-0.5">Past voice searches and text typing entries</p>
        </div>
        {logs.length > 0 && (
          <button
            onClick={onClearLogs}
            className="p-1.5 text-slate-400 hover:text-rose-400 hover:bg-slate-800 rounded-md transition-colors text-xs flex items-center gap-1"
            title="Clear all logs"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span className="text-[11px]">Clear</span>
          </button>
        )}
      </div>

      {/* Logs List */}
      <div className="flex-1 overflow-y-auto p-3 flex flex-col gap-2">
        {logs.length > 0 ? (
          logs.map((log) => {
            const isTyping = log.source === 'typing' || log.mode === 'typing';

            return (
              <div
                key={log.id}
                className="p-3 rounded-xl bg-[#121622] border border-slate-800/80 hover:border-slate-700 transition-colors flex flex-col gap-2 select-text"
              >
                <div className="flex items-center justify-between text-[11px] text-slate-400 select-none">
                  <span className="flex items-center gap-1.5 font-medium text-slate-300">
                    {isTyping ? (
                      <>
                        <Keyboard className="w-3 h-3 text-indigo-400" />
                        <span>Typed into {log.targetApp || 'Window'}</span>
                      </>
                    ) : (
                      <>
                        <Globe className="w-3 h-3 text-cyan-400" />
                        <span>Google Search</span>
                      </>
                    )}
                  </span>
                  <span className="text-slate-500 font-mono text-[10px]">{formatTime(log.timestamp)}</span>
                </div>

                <p className="text-xs font-normal text-slate-100 break-words leading-relaxed">
                  "{log.query}"
                </p>

                <div className="flex items-center justify-between pt-1.5 border-t border-slate-800/60 select-none text-xs">
                  <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-800 text-slate-400">
                    {isTyping ? 'INSERTED' : 'DISPATCHED'}
                  </span>

                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => handleCopy(log.id, log.query)}
                      className="p-1 text-slate-400 hover:text-white rounded hover:bg-slate-800 transition-colors"
                      title="Copy"
                    >
                      <Copy className="w-3 h-3" />
                    </button>

                    {onSendToCanvas && (
                      <button
                        onClick={() => onSendToCanvas(log.query)}
                        className="p-1 text-blue-400 hover:text-blue-300 rounded hover:bg-slate-800 transition-colors"
                        title="Add to Canvas"
                      >
                        <PlusSquare className="w-3 h-3" />
                      </button>
                    )}

                    {onSendToNotes && (
                      <button
                        onClick={() => onSendToNotes(log.query)}
                        className="p-1 text-emerald-400 hover:text-emerald-300 rounded hover:bg-slate-800 transition-colors"
                        title="Append to Notes"
                      >
                        <ArrowUpRight className="w-3 h-3" />
                      </button>
                    )}

                    {!isTyping && (
                      <button
                        onClick={() => onReSearch(log.query)}
                        className="p-1 text-slate-400 hover:text-slate-200 rounded hover:bg-slate-800 transition-colors"
                        title="Open in Browser"
                      >
                        <ExternalLink className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-slate-500 p-6 text-center">
            <Clock className="w-8 h-8 mb-2 text-slate-600" />
            <p className="text-xs font-medium text-slate-300">No Activity Yet</p>
            <p className="text-[11px] text-slate-500 max-w-[200px] mt-1 leading-relaxed">
              Use Voice Search or Voice Typing to see dispatches recorded here.
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
