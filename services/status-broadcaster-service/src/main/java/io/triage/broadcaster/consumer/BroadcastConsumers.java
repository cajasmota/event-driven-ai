package io.triage.broadcaster.consumer;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import io.triage.broadcaster.websocket.WsSessionRegistry;
import io.triage.common.events.FinalTaskEvent;
import io.triage.common.events.TraceMessage;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import org.eclipse.microprofile.reactive.messaging.Incoming;

import java.util.HashMap;
import java.util.Map;

@ApplicationScoped
public class BroadcastConsumers {

    @Inject
    ObjectMapper mapper;

    @Incoming("trace-in")
    public void onTrace(TraceMessage msg) {
        WsSessionRegistry.broadcast(toJson(msg));
    }

    @Incoming("completion-in")
    public void onCompletion(FinalTaskEvent evt) {
        Map<String, Object> payload = new HashMap<>();
        payload.put("type", "FLOW_COMPLETE");
        payload.put("service", evt.serviceName());
        payload.put("status", evt.status());
        payload.put("correlationId", evt.correlationId());
        payload.put("taskId", evt.taskId());
        payload.put("timestamp", evt.timestamp());
        WsSessionRegistry.broadcast(toJson(payload));
    }

    private String toJson(Object o) {
        try {
            return mapper.writeValueAsString(o);
        } catch (JsonProcessingException e) {
            return "{}";
        }
    }
}
