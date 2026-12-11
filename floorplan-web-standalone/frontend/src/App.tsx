import React, { useState, useRef, useMemo } from 'react';
import { useLdiWebSocket } from './hooks/useLdiWebSocket';
import { useFleetLayout } from './hooks/useFleetLayout';
import { FloorplanPanzoomControls } from './components/FloorplanSVG';
import { TopBar } from './components/TopBar';
import {
  ProcessFilterBar,
  PROCESS_FILTER_OPTIONS,
  ProcessFilterOptionDef,
} from './components/ProcessFilterBar';
import { DevLayoutToolbar } from './components/DevLayoutToolbar';
import { FloorplanSVG } from './components/FloorplanSVG';
import { FloorSwitcher, FloorId } from './components/FloorSwitcher';
import { MachineDetailPopup } from './components/MachineDetailPopup';
import { AlarmPanel } from './components/AlarmPanel';
import { StatusBar } from './components/StatusBar';
import {
  FLEET_MACHINE_MAP,
  CAMERA_FOCUS_PRESETS,
} from './constants/fleet_1F';
import {
  PROCESS_FILTER_OPTIONS_2F,
  CAMERA_FOCUS_PRESETS_2F,
} from './constants/fleet_2F';
import { FleetFilterOption, MachineDef } from './types/fleet';
import { LdiMachine } from './types/ldi';

const createEmptyTelemetry = (eqpId: string, status: number): LdiMachine => ({
  eqp_id: eqpId,
  status,
  temperature: null,
  humidity: null,
  resist_dosage: null,
  scan_speed: null,
  air_vacuum: null,
  thickness: null,
  board_no: null,
  total_board: null,
  total_time: null,
  mo: null,
  fpn: null,
  layer_name: null,
  last_seen: null,
});

export const App = () => {
  const {
    machines,
    machineList,
    connectionState,
    activeAlarms,
    lastSeen,
  } = useLdiWebSocket();

  // Floor Selection state
  const [currentFloor, setCurrentFloor] = useState<FloorId>('1F');

  // Dev layout editor mode state
  const [isDevMode, setIsDevMode] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return window.location.search.includes('dev=true') || window.location.hash.includes('dev=true');
  });

  const {
    isEditMode,
    setIsEditMode,
    selectedIds,
    toggleSelectMachine,
    selectAllInProcess,
    selectByMarquee,
    clearSelection,
    fleetMachines,
    deletedIds,
    moveGroupPositions,
    updateMachinePosition,
    updateMachineSize,
    renameMachine,
    addMachine,
    deleteMachine,
    deleteSelectedMachines,
    applySizeToProcess,
    alignSelected,
    saveLayoutToServer,
    resetLayout,
    exportFleetCode,
    isDirty,
    saveStatus,
  } = useFleetLayout();

  const [selectedMachineId, setSelectedMachineId] = useState<string | null>(null);
  const [activeFilter, setActiveFilter] = useState<FleetFilterOption>('ALL');
  const [draggingInfo, setDraggingInfo] = useState<{ id: string; name: string; x: number; y: number; w?: number; h?: number; count?: number } | null>(null);

  const panzoomRef = useRef<FloorplanPanzoomControls>(null);

  // Floor-isolated fleet machines
  const activeFloorMachines = useMemo(() => {
    return fleetMachines.filter((m) => (m.floor || '1F') === currentFloor);
  }, [fleetMachines, currentFloor]);

  const handleSelectFloor = (floor: FloorId) => {
    if (floor === currentFloor) return;
    setCurrentFloor(floor);
    setSelectedMachineId(null);
    clearSelection();
    setActiveFilter('ALL');
    panzoomRef.current?.resetView?.();
  };

  // Safe Operator Mapping persistence
  const handleSaveMachineMapping = React.useCallback(
    async (id: string, newName: string, newTelemetryId?: string) => {
      const cleanTelemetryId =
        newTelemetryId !== undefined && newTelemetryId.trim() !== ''
          ? newTelemetryId.trim()
          : undefined;

      const updatedMachines = fleetMachines.map((m) =>
        m.id === id
          ? {
              ...m,
              name: newName,
              telemetryId: cleanTelemetryId,
              hasLiveFeed: Boolean(cleanTelemetryId),
            }
          : m
      );
      renameMachine(id, newName, newTelemetryId);
      try {
        await fetch('/api/layout', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ machines: updatedMachines, deletedIds }),
        });
      } catch (err) {
        console.error('Failed to persist machine mapping:', err);
      }
    },
    [renameMachine, fleetMachines, deletedIds]
  );

  // Dynamic Zone Discovery & Counts: automatically discovers all machine processes on the current floor
  const { dynamicFilterOptions, filterCounts } = useMemo(() => {
    let baseOptions: ProcessFilterOptionDef[] = [];
    if (currentFloor === '1F') {
      baseOptions = [...PROCESS_FILTER_OPTIONS];
    } else if (currentFloor === '2F') {
      baseOptions = [...PROCESS_FILTER_OPTIONS_2F];
    } else {
      // 3F, 4F, or any custom floor: starts with clean floor all button
      baseOptions = [
        {
          id: 'ALL',
          label: 'ALL FLEET',
          shortLabel: 'ALL',
          defaultCount: activeFloorMachines.length,
        },
      ];
    }

    const counts: Partial<Record<FleetFilterOption, number>> = {
      ALL: activeFloorMachines.length,
    };

    for (const opt of baseOptions) {
      if (opt.id !== 'ALL') {
        counts[opt.id] = 0;
      }
    }

    const existingIds = new Set<string>(baseOptions.map((o) => o.id));
    if (currentFloor === '1F') {
      existingIds.add('DRILLING_MAIN');
      existingIds.add('DRILLING_HOLD');
    }

    const newOptions: ProcessFilterOptionDef[] = [];

    for (const m of activeFloorMachines) {
      if (!m.process) continue;

      let targetKey: string = m.process;
      if (currentFloor === '1F' && (m.process === 'DRILLING_MAIN' || m.process === 'DRILLING_HOLD')) {
        targetKey = 'DRILLING';
      }

      counts[targetKey as FleetFilterOption] = (counts[targetKey as FleetFilterOption] || 0) + 1;

      // If this process does not have a button on the current floor, auto-generate a new button
      if (!existingIds.has(targetKey)) {
        existingIds.add(targetKey);
        newOptions.push({
          id: targetKey as FleetFilterOption,
          label: targetKey.replace(/_/g, ' ').toUpperCase(),
          shortLabel: targetKey.substring(0, 6).toUpperCase(),
          defaultCount: 0,
        });
      }
    }

    newOptions.sort((a, b) => a.label.localeCompare(b.label));

    return {
      dynamicFilterOptions: [...baseOptions, ...newOptions],
      filterCounts: counts,
    };
  }, [activeFloorMachines, currentFloor]);

  const handleSelectFilter = (filter: FleetFilterOption) => {
    setActiveFilter(filter);
    if (panzoomRef.current) {
      if (panzoomRef.current.focusProcess) {
        panzoomRef.current.focusProcess(filter);
      } else {
        const presets = currentFloor === '1F' ? CAMERA_FOCUS_PRESETS : CAMERA_FOCUS_PRESETS_2F;
        const preset = (presets as Record<string, { x: number; y: number; zoom: number }>)[filter] || {
          x: 1600,
          y: 775,
          zoom: 1.0,
        };
        panzoomRef.current.zoomToMachine(preset.x, preset.y, preset.zoom);
      }
    }
  };

  const handleSelectMachine = (eqpId: string) => {
    if (!isEditMode) {
      setSelectedMachineId(eqpId);
    }
  };

  const handleCloseDrawer = () => {
    setSelectedMachineId(null);
  };

  const handleFocusMachine = (svgX: number, svgY: number, eqpId?: string) => {
    panzoomRef.current?.zoomToMachine(svgX, svgY, 2.4);
    if (eqpId) {
      if (!isEditMode) {
        setSelectedMachineId(eqpId);
      } else {
        toggleSelectMachine(eqpId, false);
      }
    }
  };

  const handleAddMachine = (newMachine: MachineDef) => {
    addMachine(newMachine);
    toggleSelectMachine(newMachine.id, false);
    setTimeout(() => {
      const cx = Math.round(newMachine.svgX + (newMachine.cardWidth || 40) / 2);
      const cy = Math.round(newMachine.svgY + (newMachine.cardHeight || 26) / 2);
      panzoomRef.current?.zoomToMachine(cx, cy, 2.2);
    }, 50);
  };

  // Resolve selected machine object for detail drawer (reactive from current fleet layout)
  const selectedMachineDef = selectedMachineId
    ? fleetMachines.find((m) => m.id === selectedMachineId) ?? FLEET_MACHINE_MAP.get(selectedMachineId) ?? null
    : null;

  // Resolve selected machine object for edit inspector
  const primarySelectedEditMachine = selectedIds.length === 1
    ? fleetMachines.find((m) => m.id === selectedIds[0]) ?? null
    : null;

  const selectedTelemetry: LdiMachine | null = useMemo(() => {
    if (!selectedMachineId) return null;

    // 1. If explicit telemetry binding ID is configured, strict 1:1 lookup
    if (selectedMachineDef?.telemetryId) {
      if (machines[selectedMachineDef.telemetryId]) {
        return machines[selectedMachineDef.telemetryId];
      }
      // Bound ID not found in live DB -> return unmonitored baseline model (status 0 / OFF)
      return createEmptyTelemetry(selectedMachineDef.telemetryId, 0);
    }

    // 2. Direct match in live stream map (only if no explicit telemetryId)
    if (machines[selectedMachineId]) {
      return machines[selectedMachineId];
    }

    // 3. Fallback unmonitored baseline model
    return createEmptyTelemetry(selectedMachineId, selectedMachineDef?.hasLiveFeed ? 0 : 5);
  }, [selectedMachineId, selectedMachineDef, machines]);

  // Filter active alarms strictly to machines present in active floorplan layout
  const visibleAlarms = useMemo(() => {
    const activeFleetIds = new Set<string>();
    for (const m of activeFloorMachines) {
      activeFleetIds.add(m.id);
      if (m.telemetryId) activeFleetIds.add(m.telemetryId);
    }
    return activeAlarms.filter((a) => activeFleetIds.has(a.eqp_id));
  }, [activeAlarms, activeFloorMachines]);

  // Compute fleet status metrics strictly for machines present on the floorplan layout
  const fleetStatusList = useMemo<LdiMachine[]>(() => {
    return activeFloorMachines.map((fm) => {
      const live = fm.telemetryId ? machines[fm.telemetryId] : machines[fm.id];
      if (live) return live;
      return {
        eqp_id: fm.telemetryId || fm.id,
        status: fm.telemetryId ? 0 : (fm.hasLiveFeed ? 0 : 5),
        temperature: null,
        humidity: null,
        resist_dosage: null,
        scan_speed: null,
        air_vacuum: null,
        thickness: null,
        board_no: null,
        total_board: null,
        total_time: null,
        mo: null,
        fpn: null,
        layer_name: null,
        last_seen: null,
      };
    });
  }, [activeFloorMachines, machines]);

  const handleToggleDevMode = () => {
    const next = !isDevMode;
    setIsDevMode(next);
    if (!next) {
      setIsEditMode(false);
      clearSelection();
    }
  };

  return (
    <div className="flex flex-col h-screen w-screen overflow-hidden bg-[#080c16]">
      {/* Top Header Bar */}
      <TopBar
        connectionState={connectionState}
        machines={fleetStatusList}
        totalFleetCount={activeFloorMachines.length}
        currentFloor={currentFloor}
        isDevMode={isDevMode}
        onToggleDevMode={handleToggleDevMode}
      />

      {/* Process Filter Bar Toolbar */}
      <ProcessFilterBar
        activeFilter={activeFilter}
        onSelectFilter={handleSelectFilter}
        counts={filterCounts}
        options={dynamicFilterOptions}
      />

      {/* Main Floorplan Canvas */}
      <main className="flex-1 relative overflow-hidden bg-[#080c16]">
        {/* Dev Layout Toolbar: enabled when isDevMode is active */}
        {isDevMode && (
          <DevLayoutToolbar
            isEditMode={isEditMode}
            onToggleEditMode={() => {
              setIsEditMode(!isEditMode);
              if (isEditMode) clearSelection();
            }}
            onSave={saveLayoutToServer}
            onReset={resetLayout}
            onExport={exportFleetCode}
            isDirty={isDirty}
            saveStatus={saveStatus}
            selectedIds={selectedIds}
            selectedMachine={primarySelectedEditMachine}
            onSelectAllInZone={(proc) => selectAllInProcess(proc, activeFloorMachines)}
            onClearSelection={clearSelection}
            onAlign={(type) => alignSelected(type, activeFloorMachines)}
            onUpdateSize={updateMachineSize}
            onApplySizeToZone={applySizeToProcess}
            onRenameMachine={renameMachine}
            onDeleteMachine={deleteMachine}
            onDeleteSelected={deleteSelectedMachines}
            onAddMachine={handleAddMachine}
            getViewCenter={() => panzoomRef.current?.getViewCenter?.() ?? { x: 1600, y: 860 }}
            draggingMachineInfo={draggingInfo}
          />
        )}

        <FloorplanSVG
          ref={panzoomRef}
          machines={machines}
          selectedId={selectedMachineId}
          activeFilter={activeFilter}
          fleetMachines={activeFloorMachines}
          isEditMode={isEditMode}
          selectedEditMachineIds={selectedIds}
          currentFloor={currentFloor}
          onSelectMachine={handleSelectMachine}
          onToggleSelectEditMachine={toggleSelectMachine}
          onSelectByMarquee={selectByMarquee}
          onClearSelection={clearSelection}
          onUpdatePosition={updateMachinePosition}
          onMoveGroupPositions={moveGroupPositions}
          onUpdateSize={updateMachineSize}
          onDraggingChange={setDraggingInfo}
        />

        {/* Minimal Bottom-Right Floor Switcher HUD */}
        <FloorSwitcher
          currentFloor={currentFloor}
          onSelectFloor={handleSelectFloor}
        />

        {/* Active Alarm Banner (Floor 1 & Floor 2) */}
        {(currentFloor === '1F' || currentFloor === '2F') && visibleAlarms.length > 0 && (
          <AlarmPanel
            alarms={visibleAlarms}
            fleetMachines={activeFloorMachines}
            onFocusMachine={handleFocusMachine}
          />
        )}

        {/* Machine Detail Slide-Over Inspection Drawer with Safe Operator Mapping */}
        {(selectedTelemetry || selectedMachineDef) && !isEditMode && (
          <MachineDetailPopup
            key={selectedMachineDef?.id || selectedMachineId || 'detail-drawer'}
            machine={selectedTelemetry}
            machineDef={selectedMachineDef}
            onClose={handleCloseDrawer}
            onFocusMachine={(x, y, id) => handleFocusMachine(x, y, id)}
            onSaveMapping={handleSaveMachineMapping}
            availableDbMachines={machineList}
            fleetMachines={activeFloorMachines}
          />
        )}
      </main>

      {/* Bottom Status Bar */}
      <StatusBar
        lastSeen={lastSeen}
        fleetCount={activeFloorMachines.length}
        zoneCount={Object.keys(filterCounts).length - 1}
      />
    </div>
  );
};

export default App;
