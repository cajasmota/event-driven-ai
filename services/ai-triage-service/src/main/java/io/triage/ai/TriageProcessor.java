package io.triage.ai;

import io.opentelemetry.api.trace.Span;
import io.opentelemetry.instrumentation.annotations.WithSpan;
import io.triage.common.events.FeedbackReceivedEvent;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.enterprise.context.control.ActivateRequestContext;
import jakarta.inject.Inject;
import org.eclipse.microprofile.reactive.messaging.Incoming;


@ApplicationScoped
public class TriageProcessor {

    @Inject
    TriageAgent agent;

    @ActivateRequestContext
    @Incoming("feedback-in")
    @WithSpan("triage.onFeedback")
    public void onFeedback(FeedbackReceivedEvent event) {
        // enrich span for correlation-based tracing
        Span.current().setAttribute("correlation.id", event.correlationId());

        agent.triage(event.correlationId(), event.toString());
    }
}
