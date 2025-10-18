package io.triage.common.events;

import java.time.Instant;

public record FinalTaskEvent(
        String correlationId,
        String serviceName,
        String status,
        Instant timestamp,
        String taskId
) {}
