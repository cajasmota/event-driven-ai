package io.triage.ai.messaging;

import io.quarkus.kafka.client.serialization.ObjectMapperDeserializer;
import io.triage.common.events.FeedbackReceivedEvent;

public class FeedbackReceivedEventDeserializer extends ObjectMapperDeserializer<FeedbackReceivedEvent> {
    public FeedbackReceivedEventDeserializer() {
        super(FeedbackReceivedEvent.class);
    }
}
