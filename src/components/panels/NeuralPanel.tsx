import React from 'react';
import { Mic, Globe2, RefreshCw, CheckCircle2, ShieldCheck } from 'lucide-react';

interface NeuralPanelProps {
  devices: MediaDeviceInfo[];
  selectedDeviceId: string;
  onSelectDevice: (deviceId: string) => void;
  selectedLanguage: string;
  onSelectLanguage: (lang: string) => void;
  onRefreshDevices: () => void;
}

export const NeuralPanel: React.FC<NeuralPanelProps> = ({
  devices,
  selectedDeviceId,
  onSelectDevice,
  selectedLanguage,
  onSelectLanguage,
  onRefreshDevices,
}) => {
  const languages = [
    { code: 'en-US', label: 'English (US)', flag: 'US' },
    { code: 'en-IN', label: 'Hinglish / English (India)', flag: 'IN' },
    { code: 'hi-IN', label: 'Hindi (भारत)', flag: 'IN' },
    { code: 'en-GB', label: 'English (UK)', flag: 'GB' },
    { code: 'es-ES', label: 'Spanish (Español)', flag: 'ES' },
  ];

  return (
    <div className="flex flex-col h-full text-slate-200 p-4 gap-4 overflow-y-auto bg-[#0d1017]">
      {/* Header Info */}
      <div className="flex items-center justify-between pb-2 border-b border-slate-800/80">
        <div>
          <h3 className="text-xs font-semibold text-slate-100 tracking-wide">
            Audio Device & Speech Model
          </h3>
          <p className="text-[11px] text-slate-400 mt-0.5">
            Configures voice capture across Search, Voice Typing, and Canvas Notes
          </p>
        </div>
        <button
          onClick={onRefreshDevices}
          className="p-1.5 text-slate-400 hover:text-white rounded-md hover:bg-slate-800 transition-colors"
          title="Refresh Microphone Devices"
        >
          <RefreshCw className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Microphone Selection */}
      <div className="flex flex-col gap-2">
        <label className="text-xs font-medium text-slate-300 flex items-center gap-1.5">
          <Mic className="w-3.5 h-3.5 text-blue-400" />
          Active Microphone
        </label>
        
        <div className="relative">
          <select
            value={selectedDeviceId}
            onChange={(e) => onSelectDevice(e.target.value)}
            className="w-full bg-[#131926] border border-slate-700/60 text-slate-200 text-xs rounded-lg px-3 py-2.5 outline-none focus:border-blue-500 transition-colors appearance-none cursor-pointer"
          >
            {devices.length > 0 ? (
              devices.map((device, idx) => (
                <option key={device.deviceId || idx} value={device.deviceId} className="bg-[#131926]">
                  {device.label || `Microphone ${idx + 1}`}
                </option>
              ))
            ) : (
              <option value="" disabled className="bg-[#131926]">
                Default System Microphone
              </option>
            )}
          </select>
          <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2.5 text-slate-400 text-[10px]">
            ▼
          </div>
        </div>

        <div className="flex items-center justify-between px-1 text-[11px] text-slate-500 font-mono">
          <span>{devices.length || 1} audio device(s) ready</span>
          <span className="flex items-center gap-1 text-emerald-400">
            <CheckCircle2 className="w-3 h-3" /> Connected
          </span>
        </div>
      </div>

      {/* Language Selection */}
      <div className="flex flex-col gap-2 pt-2 border-t border-slate-800/80">
        <label className="text-xs font-medium text-slate-300 flex items-center gap-1.5">
          <Globe2 className="w-3.5 h-3.5 text-indigo-400" />
          Recognition Language
        </label>

        <div className="flex flex-col gap-1.5">
          {languages.map((lang) => {
            const isSelected = selectedLanguage === lang.code;
            return (
              <button
                key={lang.code}
                onClick={() => onSelectLanguage(lang.code)}
                className={`flex items-center justify-between p-2.5 rounded-lg border text-left text-xs transition-colors ${
                  isSelected
                    ? 'bg-[#182032] border-blue-500/50 text-white font-medium shadow-sm'
                    : 'bg-[#121622] border-slate-800/80 text-slate-300 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-800 text-slate-400 border border-slate-700">
                    {lang.flag}
                  </span>
                  <span>{lang.label}</span>
                </div>
                {isSelected && <span className="w-1.5 h-1.5 rounded-full bg-blue-400" />}
              </button>
            );
          })}
        </div>
      </div>

      {/* Privacy note */}
      <div className="mt-auto p-3 bg-[#111622] rounded-xl border border-slate-800/80 flex items-start gap-2.5 text-slate-400 text-xs">
        <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
        <div className="leading-relaxed">
          <p className="text-slate-200 font-medium">Privacy Guaranteed</p>
          <p className="text-slate-400 text-[11px] mt-0.5">
            Voice is processed in real time via the local Web Speech API. Audio is never recorded or stored.
          </p>
        </div>
      </div>
    </div>
  );
};
