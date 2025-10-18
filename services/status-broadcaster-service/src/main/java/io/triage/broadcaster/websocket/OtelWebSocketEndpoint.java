package io.triage.broadcaster.websocket;

import jakarta.websocket.OnClose;
import jakarta.websocket.OnError;
import jakarta.websocket.OnMessage;
import jakarta.websocket.OnOpen;
import jakarta.websocket.Session;
import jakarta.websocket.server.ServerEndpoint;

@ServerEndpoint("/ws/otel")
public class OtelWebSocketEndpoint {

    @OnOpen
    public void onOpen(Session session) {
        OtelWsSessionRegistry.add(session);
    }

    @OnClose
    public void onClose(Session session) {
        OtelWsSessionRegistry.remove(session);
    }

    @OnError
    public void onError(Session session, Throwable thr) {
        // no-op: avoid breaking the session registry
    }

    @OnMessage
    public void onMessage(String msg, Session session) {
        // OTEL stream is server-push only; ignore incoming messages
    }
}
