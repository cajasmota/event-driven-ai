package io.triage.common.events;

import java.time.Instant;

public record SpamClassifiedEvent(
        String correlationId,
        Instant timestamp
) {}
