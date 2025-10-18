package io.triage.offerassign;

import io.opentelemetry.api.trace.Span;
import io.opentelemetry.instrumentation.annotations.WithSpan;
import io.triage.common.entities.AssignedOfferEntity;
import io.triage.common.events.TriageActionEvent;
import jakarta.inject.Inject;
import org.eclipse.microprofile.reactive.messaging.Incoming;

import jakarta.enterprise.context.ApplicationScoped;
import java.time.Instant;
import java.util.Map;

@ApplicationScoped
public class OfferAssignmentConsumer {

    @Inject
    AssignedOfferRepository repository;

    @Incoming("offer-assign-in")
    @WithSpan("offer.assign")
    public void onOfferAssignment(TriageActionEvent event) {
        if (!"OFFER".equalsIgnoreCase(event.actionType())) {
            return;
        }
        // add helpful attributes
        Span.current().setAttribute("correlation.id", event.correlationId());
        Span.current().setAttribute("triage.type", event.actionType());

        Map<String, String> details = event.details();
        AssignedOfferEntity entity = new AssignedOfferEntity();
        entity.correlationId = event.correlationId();
        entity.feedbackCorrelationId = event.correlationId();
        if (details != null) {
            entity.offerCode = details.getOrDefault("offerCode", details.getOrDefault("product", ""));
            entity.customerEmail = details.getOrDefault("customerEmail", "");
            entity.customerId = details.getOrDefault("customerId", entity.customerId);
            entity.reason = details.getOrDefault("reason", entity.reason);
        }
        entity.assignmentDate = Instant.now();
        // Try enrich from feedback by correlationId
        try {
            io.triage.common.entities.FeedbackEntity fb = io.triage.common.entities.FeedbackEntity.find("correlationId", event.correlationId()).firstResult();
            if (fb != null) {
                entity.customerId = (entity.customerId == null || entity.customerId.isBlank()) ? fb.customerId : entity.customerId;
            }
        } catch (Exception ignored) {}
        repository.persist(entity);
    }
}
