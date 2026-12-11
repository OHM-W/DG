import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useLdiWebSocket } from '../hooks/useLdiWebSocket';

describe('useLdiWebSocket optimization & dirty-checking', () => {
  let mockServerWs: any;

  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ list: [], machines: {} }),
    }));

    (globalThis as any).WebSocket = class MockWebSocket {
      public onopen: any;
      public onmessage: any;
      public onclose: any;
      public onerror: any;
      constructor() {
        mockServerWs = this;
        setTimeout(() => {
          if (this.onopen) this.onopen();
        }, 10);
      }
      close() {}
      send() {}
    };
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('preserves machine state reference when identical telemetry arrives (bails out re-render)', async () => {
    const { result } = renderHook(() => useLdiWebSocket({ wsUrl: 'ws://mock/ws' }));

    await act(async () => {
      await new Promise((r) => setTimeout(r, 20));
    });

    // 1. First telemetry update
    act(() => {
      mockServerWs.onmessage({
        data: JSON.stringify({
          type: 'telemetry_update',
          list: [
            { eqp_id: 'LDI-01', status: 1, process_type: 'LASER' },
            { eqp_id: 'LDI-02', status: 0, process_type: 'LASER' },
          ],
        }),
      });
    });

    const firstRef = result.current.machines;
    expect(firstRef['LDI-01'].status).toBe(1);

    // 2. Second telemetry update with EXACT SAME data
    act(() => {
      mockServerWs.onmessage({
        data: JSON.stringify({
          type: 'telemetry_update',
          list: [
            { eqp_id: 'LDI-01', status: 1, process_type: 'LASER' },
            { eqp_id: 'LDI-02', status: 0, process_type: 'LASER' },
          ],
        }),
      });
    });

    const secondRef = result.current.machines;
    // CRITICAL PROOF: References MUST be identical because no values changed!
    expect(secondRef).toBe(firstRef);

    // 3. Third telemetry update with a changed status
    act(() => {
      mockServerWs.onmessage({
        data: JSON.stringify({
          type: 'telemetry_update',
          list: [
            { eqp_id: 'LDI-01', status: 3, process_type: 'LASER' }, // Status changed to ALARM
            { eqp_id: 'LDI-02', status: 0, process_type: 'LASER' },
          ],
        }),
      });
    });

    const thirdRef = result.current.machines;
    // References MUST differ because machine state changed
    expect(thirdRef).not.toBe(secondRef);
    expect(thirdRef['LDI-01'].status).toBe(3);
  });
});
