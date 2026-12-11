import React from 'react';

export type FloorId = '1F' | '2F' | '3F' | '4F';

export interface FloorSwitcherProps {
  currentFloor: FloorId;
  onSelectFloor: (floor: FloorId) => void;
}

const FLOORS: { id: FloorId; label: string; desc: string }[] = [
  { id: '4F', label: '4F', desc: 'Floor 4 (CAD Layout)' },
  { id: '3F', label: '3F', desc: 'Floor 3 (CAD Layout)' },
  { id: '2F', label: '2F', desc: 'Floor 2 (CAD Layout)' },
  { id: '1F', label: '1F', desc: 'Floor 1 (Primary Fleet)' },
];

export const FloorSwitcher: React.FC<FloorSwitcherProps> = ({
  currentFloor,
  onSelectFloor,
}) => {
  return (
    <div
      data-testid="floor-switcher"
      className="absolute bottom-4 right-4 z-40 bg-[#0b101b]/95 border border-slate-800 rounded-md p-1 shadow-2xl backdrop-blur-sm flex flex-col items-center gap-1 select-none font-mono"
    >
      <div className="px-2 py-0.5 text-[9px] font-bold tracking-wider text-slate-500 uppercase flex items-center justify-center">
        <span>FLOOR</span>
      </div>

      <div className="flex flex-col gap-1 w-full">
        {FLOORS.map((floor) => {
          const isActive = currentFloor === floor.id;
          return (
            <button
              key={floor.id}
              data-testid={`floor-btn-${floor.id}`}
              onClick={() => onSelectFloor(floor.id)}
              title={floor.desc}
              className={`px-3 py-1 text-xs font-semibold rounded transition-all flex items-center justify-between gap-2 min-w-[56px] cursor-pointer ${
                isActive
                  ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/50 shadow-sm'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60 border border-transparent'
              }`}
            >
              <span>{floor.label}</span>
              {isActive ? (
                <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse" />
              ) : (
                <span className="w-1.5 h-1.5" />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default FloorSwitcher;
