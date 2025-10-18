package io.triage.broadcaster.messaging;

import io.quarkus.kafka.client.serialization.ObjectMapperDeserializer;
import io.triage.common.events.FinalTaskEvent;

public class FinalTaskEventDeserializer extends ObjectMapperDeserializer<FinalTaskEvent> {
    public FinalTaskEventDeserializer() {
        super(FinalTaskEvent.class);
    }
}
