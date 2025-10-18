package io.triage.common.events;

import java.time.Instant;
import java.util.Map;

public record TraceMessage(
        String correlationId,
        String type,
        String service,
        String description,
        Instant timestamp,
        Map<String, String> attrs
) {}
