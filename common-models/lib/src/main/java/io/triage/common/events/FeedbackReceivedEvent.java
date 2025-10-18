package io.triage.common.events;

import java.time.Instant;

public record FeedbackReceivedEvent(
        String correlationId,
        String customerId,
        String product,
        Integer rating,
        String comment,
        Instant timestamp
) {}
