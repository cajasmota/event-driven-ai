package io.triage.opportunity;

import io.quarkus.kafka.client.serialization.ObjectMapperDeserializer;
import io.triage.common.events.TriageActionEvent;

public class TriageActionEventDeserializer extends ObjectMapperDeserializer<TriageActionEvent> {
    public TriageActionEventDeserializer() {
        super(TriageActionEvent.class);
    }
}
