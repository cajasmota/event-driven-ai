package io.triage.broadcaster.messaging;

import io.quarkus.kafka.client.serialization.ObjectMapperDeserializer;
import io.triage.common.events.TraceMessage;

public class TraceMessageDeserializer extends ObjectMapperDeserializer<TraceMessage> {
    public TraceMessageDeserializer() {
        super(TraceMessage.class);
    }
}
