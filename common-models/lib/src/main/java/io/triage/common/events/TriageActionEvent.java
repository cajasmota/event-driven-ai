package io.triage.common.events;

import java.time.Instant;
import java.util.Map;

public record TriageActionEvent(
        String correlationId,
        String actionType,
        String summary,
        Map<String, String> details,
        Instant timestamp
) {}
