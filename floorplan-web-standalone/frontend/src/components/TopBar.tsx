import { useState, useEffect } from 'react';
import { ConnectionState, LdiMachine } from '../types/ldi';

export interface TopBarProps {
  connectionState?: ConnectionState;
  machines: LdiMachine[];
  totalFleetCount?: number;
  currentFloor?: string;
  isDevMode?: boolean;
  onToggleDevMode?: () => void;
}

export const TopBar = ({
  connectionState,
  machines,
  totalFleetCount,
  currentFloor = '1F',
  isDevMode = false,
  onToggleDevMode,
}: TopBarProps) => {
  const [timeStr, setTimeStr] = useState<string>('');

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setTimeStr(now.toLocaleTimeString('en-GB', { hour12: false }));
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  const total = totalFleetCount ?? machines.length;
  const running = machines.filter((m) => m.status === 1).length;
  const idle = machines.filter((m) => m.status === 2).length;
  const alarm = machines.filter((m) => m.status === 3).length;
  const loto = machines.filter((m) => m.status === 4).length;
  const off = machines.filter((m) => m.status === 0 || m.status === undefined).length;
  const undefine = machines.filter((m) => m.status === 5).length;

  return (
    <header
      data-testid="top-bar"
      className="h-12 bg-[#0c121e] border-b border-slate-800/90 px-4 flex items-center justify-between select-none z-30 relative"
    >
      {/* Brand & Factory Metadata */}
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2">
          <h1 className="text-xs font-semibold tracking-tight text-slate-200 uppercase font-sans">
            Factory Floor {currentFloor} • Plant Twin
          </h1>
          <span className="text-[10px] font-mono px-1.5 py-0.5 bg-slate-800/80 border border-slate-700/60 text-slate-400 rounded">
            REV 2.4
          </span>
          {onToggleDevMode && (
            <button
              type="button"
              onClick={onToggleDevMode}
              className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold border transition-all cursor-pointer flex items-center gap-1.5 ${
                isDevMode
                  ? 'bg-amber-500/20 text-amber-300 border-amber-500/60 shadow-sm shadow-amber-500/20'
                  : 'bg-slate-800/80 text-slate-400 border-slate-700/60 hover:text-slate-200 hover:border-slate-500'
              }`}
              title="Toggle Layout Editing Toolbar"
            >
              <span className={`w-1.5 h-1.5 rounded-full ${isDevMode ? 'bg-amber-400 animate-pulse' : 'bg-slate-500'}`} />
              <span>DEV EDIT: {isDevMode ? 'ON' : 'OFF'}</span>
            </button>
          )}
        </div>
      </div>

      {/* KPI Status Strip: Clean, High-Density Industrial Summary */}
      <div className="hidden lg:flex items-center bg-slate-900/90 border border-slate-800 rounded divide-x divide-slate-800 text-xs font-mono">
        <div className="px-3 py-1 flex items-center gap-1.5">
          <span className="text-slate-500 text-[11px]">FLEET:</span>
          <span className="font-bold text-slate-200">{total}</span>
        </div>
        <div className="px-3 py-1 flex items-center gap-1.5 text-emerald-400">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
          <span className="text-slate-400 text-[11px]">RUN:</span>
          <span className="font-bold">{running}</span>
        </div>
        <div className="px-3 py-1 flex items-center gap-1.5 text-amber-400">
          <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
          <span className="text-slate-400 text-[11px]">IDLE:</span>
          <span className="font-bold">{idle}</span>
        </div>
        <div className={`px-3 py-1 flex items-center gap-1.5 ${
          alarm > 0 ? 'bg-red-950/60 text-red-300 font-bold border-red-600/50' : 'text-slate-400'
        }`}>
          <span className={`w-1.5 h-1.5 rounded-full ${alarm > 0 ? 'bg-red-500' : 'bg-red-900'}`} />
          <span className="text-slate-400 text-[11px]">ALARM:</span>
          <span>{alarm}</span>
        </div>
        {loto > 0 && (
          <div className="px-3 py-1 flex items-center gap-1.5 text-cyan-400">
            <span className="w-1.5 h-1.5 rounded-full bg-cyan-500" />
            <span className="text-slate-400 text-[11px]">PM:</span>
            <span className="font-bold">{loto}</span>
          </div>
        )}
        <div className="px-3 py-1 flex items-center gap-1.5 text-slate-400">
          <span className="w-1.5 h-1.5 rounded-full bg-slate-600" />
          <span className="text-slate-500 text-[11px]">OFF:</span>
          <span className="font-bold">{off}</span>
        </div>
        {undefine > 0 && (
          <div className="px-3 py-1 flex items-center gap-1.5 text-slate-500">
            <span className="text-slate-500 text-[11px]">UNMAPPED:</span>
            <span>{undefine}</span>
          </div>
        )}
      </div>

      {/* Right Controls: Connection Status & System Clock */}
      <div className="flex items-center gap-2.5">
        {connectionState && (
          <div className="hidden sm:flex items-center gap-1.5 px-2 py-1 bg-slate-900/80 rounded border border-slate-800 text-[11px] font-mono">
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                connectionState === 'connected'
                  ? 'bg-emerald-400 animate-pulse'
                  : connectionState === 'reconnecting'
                  ? 'bg-amber-400 animate-ping'
                  : 'bg-red-500'
              }`}
            />
            <span className="text-slate-400 uppercase text-[10px]">{connectionState}</span>
          </div>
        )}
        {/* Precision Clock */}
        <div className="hidden sm:block font-mono text-xs text-slate-400 px-2 py-1 bg-slate-900/80 rounded border border-slate-800">
          {timeStr || '--:--:--'}
        </div>
      </div>
    </header>
  );
};

export default TopBar;
