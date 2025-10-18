"use client";
import { create } from "zustand";

export type TraceMessage = {
  raw: string;
  correlationId: string;
  ts: number;
};

type State = {
  messagesByCorrelation: Record<string, TraceMessage[]>;
  correlationIds: string[];
  addRawMessage: (raw: string) => void;
  clear: () => void;
};

function extractCorrelationId(raw: string): string {
  try {
    const obj = JSON.parse(raw);
    const cid = obj.correlationId || obj.correlationID || obj.correlation_id;
    if (typeof cid === "string" && cid.length > 0) return cid;
  } catch {
    // not JSON
  }
  return "unknown";
}

export const useWsStore = create<State>((set, get) => ({
  messagesByCorrelation: {},
  correlationIds: [],
  addRawMessage: (raw: string) => {
    const cid = extractCorrelationId(raw);
    const msg: TraceMessage = { raw, correlationId: cid, ts: Date.now() };
    const current = get().messagesByCorrelation[cid] || [];
    const updated = { ...get().messagesByCorrelation, [cid]: [msg, ...current] };
    const ids = get().correlationIds.includes(cid)
      ? get().correlationIds
      : [cid, ...get().correlationIds];
    set({ messagesByCorrelation: updated, correlationIds: ids });
  },
  clear: () => set({ messagesByCorrelation: {}, correlationIds: [] }),
}));
