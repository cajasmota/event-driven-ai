package io.triage.feedback;

import io.opentelemetry.api.trace.Span;
import io.opentelemetry.instrumentation.annotations.WithSpan;
import io.triage.common.entities.FeedbackEntity;
import io.triage.common.events.TriageActionEvent;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import org.eclipse.microprofile.reactive.messaging.Channel;
import org.eclipse.microprofile.reactive.messaging.Emitter;
import org.eclipse.microprofile.reactive.messaging.Incoming;

import jakarta.enterprise.context.ApplicationScoped;
import org.eclipse.microprofile.reactive.messaging.Message;

import java.time.Instant;
import java.util.Map;
import java.util.concurrent.CompletionStage;

@ApplicationScoped
public class SpamConsumer {

    @Inject
    FeedbackRepository repository;

    @Incoming("spam-in")
    @WithSpan("spam.mark")
    public CompletionStage<Void> markSpam(Message<TriageActionEvent> msg) {
        try {
            TriageActionEvent event = msg.getPayload();
            // add helpful attributes
            Span.current().setAttribute("correlation.id", event.correlationId());
            Span.current().setAttribute("triage.type", event.actionType());

            FeedbackEntity toUpdate = repository.find("correlationId", event.correlationId()).firstResult();
            if (toUpdate != null) {
                toUpdate.isSpam = true;
                repository.update(toUpdate);
            }

            return msg.ack();

        } catch (Exception e) {
            return msg.nack(e);
        }
    }
}
