import { create } from "zustand";

// Minimal OTEL event type emitted by backend broadcaster
export type OtelUiEvent = {
  type: string; // "OTEL_SPAN" (or others in future)
  correlationId?: string;
  service?: string;
  opLabel?: string;
  spanId?: string;
  parentSpanId?: string | null;
  startTime?: number | null;
  endTime?: number | null;
  status?: string;
  attrs?: Record<string, any>;
  links?: Array<{ traceId: string; spanId: string }>;
  _ts?: number; // client receive timestamp
  _raw?: string; // raw json string
};

// Store shape
export interface OtelWsState {
  connected: boolean;
  error?: string;
  events: OtelUiEvent[];
  add: (evt: OtelUiEvent) => void;
  setConnected: (c: boolean) => void;
  setError: (e?: string) => void;
  clear: () => void;
}

export const useOtelWsStore = create<OtelWsState>((set) => ({
  connected: false,
  error: undefined,
  events: [],
  add: (evt) => set((s) => ({ events: [...s.events, evt] })),
  setConnected: (c) => set({ connected: c }),
  setError: (e) => set({ error: e }),
  clear: () => set({ events: [] })
}));

// Singleton WS connection with auto-reconnect
let socket: WebSocket | null = null;
let reconnectTimer: any = null;

function wsUrl(): string {
    return  "ws://localhost:8088/ws/otel"
}

function connect() {
  if (typeof window === "undefined") return;
  if (socket && (socket.readyState === WebSocket.OPEN || socket.readyState === WebSocket.CONNECTING)) return;

  try {
    socket = new WebSocket(wsUrl());
    socket.onopen = () => {
      useOtelWsStore.getState().setConnected(true);
      useOtelWsStore.getState().setError(undefined);
    };
    socket.onclose = () => {
      useOtelWsStore.getState().setConnected(false);
      if (reconnectTimer) clearTimeout(reconnectTimer);
      reconnectTimer = setTimeout(connect, 1500);
    };
    socket.onerror = () => {
      useOtelWsStore.getState().setError("WebSocket error");
    };
    socket.onmessage = (ev) => {
      try {
        const parsed: OtelUiEvent = JSON.parse(ev.data);
        useOtelWsStore.getState().add({ ...parsed, _ts: Date.now(), _raw: ev.data });
      } catch (e) {
        // ignore
      }
    };
  } catch (e) {
    // schedule reconnect
    if (reconnectTimer) clearTimeout(reconnectTimer);
    reconnectTimer = setTimeout(connect, 1500);
  }
}

// Ensure connection stays alive across navigations
if (typeof window !== "undefined") {
  // Attempt immediately and also on visibility changes in case of background tab throttling
  connect();
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") connect();
  });
}
