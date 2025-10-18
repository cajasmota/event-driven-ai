package io.triage.feedback;

import io.opentelemetry.api.trace.Span;
import io.opentelemetry.instrumentation.annotations.WithSpan;
import io.triage.common.entities.FeedbackEntity;
import io.triage.common.events.FeedbackReceivedEvent;
import jakarta.inject.Inject;
import jakarta.ws.rs.*;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import org.bson.types.ObjectId;
import org.eclipse.microprofile.reactive.messaging.Channel;
import org.eclipse.microprofile.reactive.messaging.Emitter;

import java.net.URI;
import java.time.Instant;
import java.util.List;

@Path("/api/feedback")
@Produces(MediaType.APPLICATION_JSON)
@Consumes(MediaType.APPLICATION_JSON)
public class FeedbackResource {

    @Inject
    FeedbackRepository repository;

    @Channel("feedback-out")
    Emitter<FeedbackReceivedEvent> feedbackOut;

    @GET
    public List<FeedbackEntity> list() {
        return repository.listAll();
    }

    @GET
    @Path("/{id}")
    public FeedbackEntity get(@PathParam("id") String id) {
        FeedbackEntity entity = repository.findById(new ObjectId(id));
        if (entity == null) throw new NotFoundException();
        return entity;
    }

    @POST
    @WithSpan("feedback.process")
    public Response create(FeedbackEntity entity) {
        String correlationId = Span.current().getSpanContext().getTraceId();
        Span.current().setAttribute("feedback.flow", true);
        Span.current().setAttribute("correlation.id", correlationId);

        entity.correlationId = correlationId;
        entity.timestamp = Instant.now();
        repository.persist(entity);

        FeedbackReceivedEvent event = new FeedbackReceivedEvent(
                correlationId,
                entity.customerId,
                entity.product,
                entity.rating,
                entity.comment,
                entity.timestamp
        );
        feedbackOut.send(event);

        return Response.created(URI.create("/api/feedback/" + entity.id.toString())).entity(entity).build();
    }

    @PUT
    @Path("/{id}")
    public Response update(@PathParam("id") String id, FeedbackEntity update) {
        FeedbackEntity existing = repository.findById(new ObjectId(id));
        if (existing == null) throw new NotFoundException();
        existing.correlationId = update.correlationId;
        existing.customerId = update.customerId;
        existing.product = update.product;
        existing.rating = update.rating;
        existing.comment = update.comment;
        existing.timestamp = update.timestamp;
        existing.isSpam = update.isSpam;
        repository.update(existing);
        return Response.ok(existing).build();
    }

    @DELETE
    @Path("/{id}")
    public void delete(@PathParam("id") String id) {
        repository.deleteById(new ObjectId(id));
    }
}
