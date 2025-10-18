package io.triage.broadcaster.websocket;

import jakarta.websocket.OnClose;
import jakarta.websocket.OnError;
import jakarta.websocket.OnOpen;
import jakarta.websocket.server.ServerEndpoint;
import jakarta.websocket.Session;

@ServerEndpoint("/ws/trace")
public class TraceWebSocketEndpoint {

    @OnOpen
    public void onOpen(Session session) {
        WsSessionRegistry.add(session);
    }

    @OnClose
    public void onClose(Session session) {
        WsSessionRegistry.remove(session);
    }

    @OnError
    public void onError(Session session, Throwable throwable) {
        WsSessionRegistry.remove(session);
    }
}
