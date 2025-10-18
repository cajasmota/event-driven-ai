package io.triage.opportunity;

import io.opentelemetry.api.trace.Span;
import io.opentelemetry.instrumentation.annotations.WithSpan;
import io.triage.common.entities.OpportunityEntity;
import io.triage.common.events.TriageActionEvent;
import jakarta.inject.Inject;
import org.eclipse.microprofile.reactive.messaging.Incoming;

import jakarta.enterprise.context.ApplicationScoped;
import java.time.Instant;
import java.util.Map;

@ApplicationScoped
public class OpportunityConsumer {

    @Inject
    OpportunityRepository repository;

    @Incoming("opportunity-in")
    @WithSpan("opportunity.handle")
    public void onOpportunity(TriageActionEvent event) {
        if (!"OPPORTUNITY".equalsIgnoreCase(event.actionType())) {
            return;
        }
        // add helpful attributes
        Span.current().setAttribute("correlation.id", event.correlationId());
        Span.current().setAttribute("triage.type", event.actionType());

        Map<String, String> details = event.details();
        OpportunityEntity entity = new OpportunityEntity();
        entity.correlationId = event.correlationId();
        entity.feedbackCorrelationId = event.correlationId();
        if (details != null) {
            entity.leadScore = parseInteger(details.get("leadScore"), 0);
            entity.sourceFeedbackId = details.getOrDefault("sourceFeedbackId", "");
            entity.notes = event.summary();
            entity.customerId = details.getOrDefault("customerId", entity.customerId);
            entity.customerEmail = details.getOrDefault("customerEmail", entity.customerEmail);
            entity.customerName = details.getOrDefault("customerName", entity.customerName);
        } else {
            entity.notes = event.summary();
        }
        entity.createdAt = java.time.Instant.now();

        repository.persist(entity);
    }

    private static Integer parseInteger(String value, int defaultValue) {
        if (value == null || value.isBlank()) return defaultValue;
        try { return Integer.parseInt(value.trim()); } catch (NumberFormatException e) { return defaultValue; }
    }
}
