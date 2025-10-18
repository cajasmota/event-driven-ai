package io.triage.followup;

import io.opentelemetry.api.trace.Span;
import io.opentelemetry.instrumentation.annotations.WithSpan;
import io.triage.common.entities.FollowupTaskEntity;
import io.triage.common.events.TriageActionEvent;
import jakarta.inject.Inject;
import org.eclipse.microprofile.reactive.messaging.Incoming;

import jakarta.enterprise.context.ApplicationScoped;

import java.time.Instant;
import java.util.Map;

@ApplicationScoped
public class FollowupConsumer {

    @Inject
    FollowupTaskRepository repository;


    @Incoming("followup-in")
    @WithSpan("followup.handle")
    public void onFollowup(TriageActionEvent event) {

        if (!"FOLLOWUP".equalsIgnoreCase(event.actionType())) {
            return;
        }

        // add helpful attributes
        Span.current().setAttribute("correlation.id", event.correlationId());
        Span.current().setAttribute("triage.type", event.actionType());

        Map<String, String> details = event.details();
        FollowupTaskEntity entity = new FollowupTaskEntity();
        entity.correlationId = event.correlationId();
        entity.feedbackCorrelationId = event.correlationId();
        entity.notes = event.summary();

        if (details != null) {
            entity.customerId = details.getOrDefault("customerId", entity.customerId);
            entity.customerEmail = details.getOrDefault("customerEmail", entity.customerEmail);
            entity.customerName = details.getOrDefault("customerName", entity.customerName);
            entity.assignedTo = details.getOrDefault("assignedTo", "");
            entity.priority = details.getOrDefault("priority", "P3");
        } else {
            entity.priority = "P3";
        }

        entity.creationTimestamp = Instant.now();
        repository.persist(entity);
    }
}
