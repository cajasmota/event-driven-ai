"use client";
import { useEffect, useRef } from "react";
import { useWsStore } from "@/store/ws";

function resolveWsUrl(): string {
  if (process.env.NEXT_PUBLIC_WS_URL) return process.env.NEXT_PUBLIC_WS_URL;
  if (typeof window !== "undefined") {
    const proto = window.location.protocol === "https:" ? "wss:" : "ws:";
    const host = window.location.hostname;
    if (host === "localhost" || host === "127.0.0.1") {
      return `${proto}//event.local/ws/trace`;
    }
    return `${proto}//${window.location.host}/ws/trace`;
  }
  // SSR fallback; this component is client-only, so not used server-side
  return "ws://event.local/ws/trace";
}

export default function WsBridge() {
  const addRawMessage = useWsStore((s) => s.addRawMessage);
  const wsRef = useRef<WebSocket | null>(null);
  const stoppedRef = useRef(false);

  useEffect(() => {
    stoppedRef.current = false;
    const url = resolveWsUrl();

    const connect = () => {
      if (stoppedRef.current) return;
      try {
        const ws = new WebSocket(url);
        wsRef.current = ws;
        ws.onmessage = (e) => addRawMessage(String(e.data ?? ""));
        ws.onclose = () => {
          if (!stoppedRef.current) setTimeout(connect, 1000);
        };
        ws.onerror = () => {
          // swallow; reconnect logic will handle
        };
      } catch {
        setTimeout(connect, 1000);
      }
    };

    connect();

    return () => {
      stoppedRef.current = true;
      try { wsRef.current?.close(); } catch {}
      wsRef.current = null;
    };
  }, [addRawMessage]);

  return null;
}
