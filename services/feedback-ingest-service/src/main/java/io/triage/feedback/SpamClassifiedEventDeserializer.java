package io.triage.feedback;

import io.quarkus.kafka.client.serialization.ObjectMapperDeserializer;
import io.triage.common.events.SpamClassifiedEvent;

public class SpamClassifiedEventDeserializer extends ObjectMapperDeserializer<SpamClassifiedEvent> {
    public SpamClassifiedEventDeserializer() {
        super(SpamClassifiedEvent.class);
    }
}
