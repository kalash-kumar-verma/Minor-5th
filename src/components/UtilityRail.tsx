import React from 'react';
import { Mic, Cpu, Keyboard, FileText, Clock, LucideIcon } from 'lucide-react';
import { UtilityPanelId } from '../types';

interface UtilityRailProps {
  activePanel: UtilityPanelId | null;
  onTogglePanel: (panel: UtilityPanelId) => void;
  isListening: boolean;
}

interface RailItem {
  id: UtilityPanelId;
  label: string;
  icon: LucideIcon;
  shortcut: string;
}

const RAIL_ITEMS: RailItem[] = [
  { id: 'signal', label: 'Voice & Signal', icon: Mic, shortcut: 'Voice Engine' },
  { id: 'neural', label: 'Neural Inputs', icon: Cpu, shortcut: 'Microphone & Lang' },
  { id: 'shortcuts', label: 'Shortcuts', icon: Keyboard, shortcut: 'Routing & Keys' },
  { id: 'notes', label: 'Quick Notes', icon: FileText, shortcut: 'Writing App' },
  { id: 'logs', label: 'History', icon: Clock, shortcut: 'Search & Typing Logs' },
];

export const UtilityRail: React.FC<UtilityRailProps> = ({
  activePanel,
  onTogglePanel,
  isListening,
}) => {
  return (
    <aside className="w-11 bg-[#0b0e16] border-l border-slate-800/80 flex flex-col items-center py-2 z-20 shrink-0 select-none">
      <div className="flex flex-col items-center gap-1 w-full px-1">
        {RAIL_ITEMS.map((item) => {
          const isActive = activePanel === item.id;
          const Icon = item.icon;
          const isVoice = item.id === 'signal';

          return (
            <button
              key={item.id}
              onClick={() => onTogglePanel(item.id)}
              className={`relative w-8 h-8 rounded-lg flex items-center justify-center transition-colors group ${
                isActive
                  ? 'bg-slate-700/80 text-white shadow-sm'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
              }`}
              title={`${item.label} · ${item.shortcut}`}
            >
              <Icon className={`w-4 h-4 ${isVoice && isListening ? 'text-rose-400 animate-pulse' : ''}`} />

              {/* Listening dot indicator */}
              {isVoice && isListening && !isActive && (
                <span className="absolute top-1 right-1 w-1.5 h-1.5 rounded-full bg-rose-500 animate-ping" />
              )}

              {/* Active rail indicator pip */}
              {isActive && (
                <span className="absolute -left-1 top-1/2 -translate-y-1/2 w-0.5 h-3 bg-blue-400 rounded-r-full" />
              )}

              {/* Hover Tooltip */}
              <div className="absolute right-full mr-2.5 px-2 py-1 bg-[#141926] text-slate-200 text-[11px] font-medium rounded-md border border-slate-750 shadow-xl pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-50">
                {item.label}
              </div>
            </button>
          );
        })}
      </div>
    </aside>
  );
};
