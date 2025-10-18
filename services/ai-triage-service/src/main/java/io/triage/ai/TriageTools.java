package io.triage.ai;

import com.fasterxml.jackson.databind.ObjectMapper;
import dev.langchain4j.agent.tool.Tool;
import io.opentelemetry.api.trace.Span;
import io.opentelemetry.instrumentation.annotations.WithSpan;
import io.triage.ai.client.CustomerApiClient;
import io.triage.ai.client.OfferApiClient;
import io.triage.common.entities.CustomerEntity;
import io.triage.common.entities.OfferCatalogEntity;
import io.triage.common.events.TriageActionEvent;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import org.eclipse.microprofile.reactive.messaging.Channel;
import org.eclipse.microprofile.reactive.messaging.Emitter;
import org.eclipse.microprofile.rest.client.inject.RestClient;

import java.time.Instant;
import java.util.*;

@ApplicationScoped
public class TriageTools {

    @Inject
    @Channel("offer-assign-out")
    Emitter<TriageActionEvent> offerAssignOut;

    @Inject
    @Channel("opportunity-out")
    Emitter<TriageActionEvent> opportunityOut;

    @Inject
    @Channel("followup-out")
    Emitter<TriageActionEvent> followupOut;

    @Inject
    @Channel("spam-out")
    Emitter<TriageActionEvent> spamOut;

    @Inject
    ObjectMapper mapper;

    @Inject
    @RestClient
    CustomerApiClient customerApi;

    @Inject
    @RestClient
    OfferApiClient offerApi;

    @Tool("Fetch a customer by id; returns minimal info as JSON for decision support")
    @WithSpan("tool.fetchCustomerById")
    public Optional<String> fetchCustomerById(String customerId) {
        Span.current().setAttribute("llm.tool", "Fetch Customer");

        try {
            CustomerEntity customer = customerApi.getById(customerId);
            String minimal = mapper.writeValueAsString(customer);
            return Optional.of(minimal);
        } catch (Exception e) {
            return Optional.empty();
        }
    }

    @Tool("List the offer catalog; returns a small JSON array of offers")
    @WithSpan("tool.listOfferCatalog")
    public String listOfferCatalog() {
        Span.current().setAttribute("llm.tool", "List Offer Catalog");

        try {
            OfferCatalogEntity[] offers = offerApi.listCatalog();
            java.util.List<OfferCatalogEntity> limited = java.util.Arrays.stream(offers).limit(10).toList();
            return mapper.writeValueAsString(limited);
        } catch (Exception e) {
            return "[]";
        }
    }

    @Tool("Assign an existing offer to a customer. Required: customerId, offerCode, reason. (customerEmail, customerName are filled from customer profile). Publishes an OFFER action event with details.")
    @WithSpan("tool.assignOffer")
    public String assignOffer(String customerEmail, String offerCode, String reason, String customerId, String customerName) {
        Span.current().setAttribute("llm.tool", "Assign Offer");
        String cid = Span.current().getSpanContext().getTraceId();
        Span.current().setAttribute("correlation.id", cid);
        Span.current().setAttribute("triage.emit", "OFFER");

        // Validate required inputs
        if (ns(customerId).isBlank() || ns(offerCode).isBlank() || ns(reason).isBlank()) {
            return "ERROR: missing required fields (customerId, offerCode, reason)";
        }

        Map<String, String> details = new HashMap<>();
        details.put("customerId", ns(customerId));
        details.put("offerCode", ns(offerCode));
        details.put("reason", ns(reason));
        details.put("feedbackCorrelationId", cid);
        details.put("customerEmail", ns(customerEmail));
        details.put("customerName", ns(customerName));

        TriageActionEvent action = new TriageActionEvent(
                cid,
                "OFFER",
                ns(reason).isBlank() ? "Assign offer to customer" : ns(reason),
                details,
                Instant.now()
        );
        offerAssignOut.send(action);
        return "OK";
    }

    @Tool("Decide that no follow-up action is needed for this feedback; emits trace only")
    @WithSpan("tool.noActionNeeded")
    public String noActionNeeded(String reason) {
        return "OK";
    }

    @Tool("Create a business opportunity. Required: customerId, leadScore (0-100), reason. (customerEmail, customerName are filled from customer profile). Publishes an OPPORTUNITY action event with details.")
    @WithSpan("tool.createOpportunity")
    public String createOpportunity(String customerId, String leadScore, String reason, String customerEmail, String customerName) {
        Span.current().setAttribute("llm.tool", "Create Opportunity");
        String cid = Span.current().getSpanContext().getTraceId();
        Span.current().setAttribute("correlation.id", cid);
        Span.current().setAttribute("triage.emit", "OPPORTUNITY");

        // Validate required inputs
        if (ns(customerId).isBlank() || ns(leadScore).isBlank() || ns(reason).isBlank()) {
            return "ERROR: missing required fields (customerId, leadScore, reason)";
        }

        Map<String, String> details = new HashMap<>();
        details.put("customerId", ns(customerId));
        details.put("leadScore", ns(leadScore));
        details.put("reason", ns(reason));
        details.put("feedbackCorrelationId", cid);
        details.put("customerEmail", ns(customerEmail));
        details.put("customerName", ns(customerName));

        TriageActionEvent action = new TriageActionEvent(
                cid,
                "OPPORTUNITY",
                ns(reason).isBlank() ? "Create sales opportunity" : ns(reason),
                details,
                Instant.now()
        );

        opportunityOut.send(action);
        return "OK";
    }

    @Tool("Create a follow-up task. Required: customerId, assignedTo (email or team), priority (LOW|MEDIUM|HIGH), notes. (customerEmail, customerName are filled from customer profile). Publishes a FOLLOWUP action event with details.")
    @WithSpan("tool.createFollowupTask")
    public String createFollowupTask(String assignedTo, String priority, String notes, String customerId, String customerEmail, String customerName) {
        Span.current().setAttribute("llm.tool", "Create Follow-up Task");
        String cid = Span.current().getSpanContext().getTraceId();
        Span.current().setAttribute("correlation.id", cid);
        Span.current().setAttribute("triage.emit", "FOLLOWUP");

        // Validate required inputs
        if (ns(customerId).isBlank() || ns(assignedTo).isBlank() || ns(priority).isBlank() || ns(notes).isBlank()) {
            return "ERROR: missing required fields (customerId, assignedTo, priority, notes)";
        }

        Map<String, String> details = new HashMap<>();
        details.put("assignedTo", ns(assignedTo));
        details.put("priority", ns(priority));
        details.put("notes", ns(notes));
        details.put("customerId", ns(customerId));
        details.put("feedbackCorrelationId", cid);
        details.put("customerEmail", ns(customerEmail));
        details.put("customerName", ns(customerName));

        TriageActionEvent action = new TriageActionEvent(
                cid,
                "FOLLOWUP",
                ns(notes).isBlank() ? "Create follow-up task" : ns(notes),
                details,
                Instant.now()
        );

        followupOut.send(action);
        return "OK";
    }

    @Tool("Classify the current feedback as SPAM and publish an event.")
    @WithSpan("tool.markAsSpam")
    public String markAsSpam() {
        Span.current().setAttribute("llm.tool", "Mark as SPAM");
        String cid = Span.current().getSpanContext().getTraceId();
        Span.current().setAttribute("correlation.id", cid);
        Span.current().setAttribute("triage.emit", "SPAM");

        Map<String, String> details = new HashMap<>();

        TriageActionEvent action = new TriageActionEvent(
                cid,
                "SPAM",
                "Mark feedback as spam",
                details,
                Instant.now()
        );

        spamOut.send(action);

        return "OK";
    }

    private static String ns(String s) {
        return s == null ? "" : s;
    }
}

