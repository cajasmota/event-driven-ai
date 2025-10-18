package io.triage.offerassign;

import io.quarkus.kafka.client.serialization.ObjectMapperDeserializer;
import io.triage.common.events.TriageActionEvent;

public class TriageActionEventDeserializer extends ObjectMapperDeserializer<TriageActionEvent> {
    public TriageActionEventDeserializer() {
        super(TriageActionEvent.class);
    }
}
