package io.triage.broadcaster.websocket;

import jakarta.websocket.Session;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;

public class OtelWsSessionRegistry {
    private static final Set<Session> SESSIONS = ConcurrentHashMap.newKeySet();

    public static void add(Session session) {
        SESSIONS.add(session);
    }

    public static void remove(Session session) {
        SESSIONS.remove(session);
    }

    public static void broadcast(String message) {
        for (Session s : SESSIONS) {
            try {
                if (s.isOpen()) s.getAsyncRemote().sendText(message);
            } catch (Exception ignored) {}
        }
    }
}
