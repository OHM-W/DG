import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, within } from '@testing-library/react';
import { ProcessFilterBar, ProcessFilterOptionDef } from '../components/ProcessFilterBar';
import { MachineDef, FleetFilterOption } from '../types/fleet';

describe('Dynamic Zone Auto-Discovery Logic', () => {
  function computeDynamicZones(floor: string, machines: MachineDef[], baseTemplate: ProcessFilterOptionDef[]) {
    let baseOptions: ProcessFilterOptionDef[] = [];
    if (floor === '1F') {
      baseOptions = [...baseTemplate];
    } else if (floor === '2F') {
      baseOptions = [...baseTemplate];
    } else {
      baseOptions = [
        {
          id: 'ALL',
          label: 'ALL FLEET',
          shortLabel: 'ALL',
          defaultCount: machines.length,
        },
      ];
    }

    const counts: Partial<Record<FleetFilterOption, number>> = {
      ALL: machines.length,
    };

    for (const opt of baseOptions) {
      if (opt.id !== 'ALL') {
        counts[opt.id] = 0;
      }
    }

    const existingIds = new Set<string>(baseOptions.map((o) => o.id));
    if (floor === '1F') {
      existingIds.add('DRILLING_MAIN');
      existingIds.add('DRILLING_HOLD');
    }

    const newOptions: ProcessFilterOptionDef[] = [];

    for (const m of machines) {
      if (!m.process) continue;

      let targetKey: string = m.process;
      if (floor === '1F' && (m.process === 'DRILLING_MAIN' || m.process === 'DRILLING_HOLD')) {
        targetKey = 'DRILLING';
      }

      counts[targetKey as FleetFilterOption] = (counts[targetKey as FleetFilterOption] || 0) + 1;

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
      options: [...baseOptions, ...newOptions],
      counts,
    };
  }

  it('Floor 3 with no machines displays clean ALL 3F FLEET without Floor 1 zeros', () => {
    const floor3Machines: MachineDef[] = [];
    const { options, counts } = computeDynamicZones('3F', floor3Machines, []);

    expect(options.length).toBe(1);
    expect(options[0].id).toBe('ALL');
    expect(options[0].label).toBe('ALL FLEET');
    expect(counts.ALL).toBe(0);

    render(
      <ProcessFilterBar
        activeFilter="ALL"
        onSelectFilter={() => {}}
        counts={counts}
        options={options}
      />
    );

    expect(screen.getByTestId('filter-btn-ALL')).toBeInTheDocument();
    expect(screen.queryByTestId('filter-btn-DRILLING')).not.toBeInTheDocument();
    expect(screen.queryByTestId('filter-btn-OXIDE')).not.toBeInTheDocument();
  });

  it('Floor 3 with new database machines automatically generates zone buttons', () => {
    const floor3Machines: MachineDef[] = [
      { id: 'SMT-01', name: 'SMT-01', process: 'SMT_LINE' as any, svgX: 100, svgY: 100, floor: '3F' },
      { id: 'SMT-02', name: 'SMT-02', process: 'SMT_LINE' as any, svgX: 150, svgY: 100, floor: '3F' },
      { id: 'ETCH-01', name: 'ETCH-01', process: 'ETCHING' as any, svgX: 200, svgY: 100, floor: '3F' },
    ];

    const { options, counts } = computeDynamicZones('3F', floor3Machines, []);

    expect(options.length).toBe(3);
    expect(counts.ALL).toBe(3);
    expect(counts['SMT_LINE' as FleetFilterOption]).toBe(2);
    expect(counts['ETCHING' as FleetFilterOption]).toBe(1);

    const handleSelect = vi.fn();
    render(
      <ProcessFilterBar
        activeFilter="ALL"
        onSelectFilter={handleSelect}
        counts={counts}
        options={options}
      />
    );

    const smtBtn = screen.getByTestId('filter-btn-SMT_LINE');
    const etchBtn = screen.getByTestId('filter-btn-ETCHING');

    expect(smtBtn).toBeInTheDocument();
    expect(within(smtBtn).getByText('2')).toBeInTheDocument();

    expect(etchBtn).toBeInTheDocument();
    expect(within(etchBtn).getByText('1')).toBeInTheDocument();

    fireEvent.click(smtBtn);
    expect(handleSelect).toHaveBeenCalledWith('SMT_LINE');
  });

  it('Floor 1 with an additional new database process automatically appends a new zone button', () => {
    const base1F: ProcessFilterOptionDef[] = [
      { id: 'ALL', label: 'ALL FLEET', shortLabel: 'ALL' },
      { id: 'DRILLING', label: 'DRILLING', shortLabel: 'DRILL' },
      { id: 'OXIDE', label: 'OXIDE LINE', shortLabel: 'OXIDE' },
    ];

    const floor1Machines: MachineDef[] = [
      { id: 'DRL-01', name: '01', process: 'DRILLING_MAIN', svgX: 100, svgY: 100, floor: '1F' },
      { id: 'OX-01', name: '01', process: 'OXIDE', svgX: 200, svgY: 100, floor: '1F' },
      { id: 'CHEM-01', name: '01', process: 'NEW_CHEM_PROCESS' as any, svgX: 300, svgY: 100, floor: '1F' },
    ];

    const { options, counts } = computeDynamicZones('1F', floor1Machines, base1F);

    expect(options.length).toBe(4);
    expect(counts.ALL).toBe(3);
    expect(counts.DRILLING).toBe(1);
    expect(counts.OXIDE).toBe(1);
    expect(counts['NEW_CHEM_PROCESS' as FleetFilterOption]).toBe(1);

    render(
      <ProcessFilterBar
        activeFilter="ALL"
        onSelectFilter={() => {}}
        counts={counts}
        options={options}
      />
    );

    const newChemBtn = screen.getByTestId('filter-btn-NEW_CHEM_PROCESS');
    expect(newChemBtn).toBeInTheDocument();
    expect(within(newChemBtn).getByText('1')).toBeInTheDocument();
  });
});
