package io.triage.broadcaster.websocket;

import jakarta.websocket.Session;

import java.util.Collections;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;

public class WsSessionRegistry {

    private static final Set<Session> SESSIONS = Collections.newSetFromMap(new ConcurrentHashMap<>());

    public static void add(Session s) {
        if (s != null) SESSIONS.add(s);
    }

    public static void remove(Session s) {
        if (s != null) SESSIONS.remove(s);
    }

    public static void broadcast(String message) {
        for (Session s : SESSIONS) {
            if (s.isOpen()) {
                try {
                    s.getAsyncRemote().sendText(message);
                } catch (Exception ignored) {
                }
            }
        }
    }
}
