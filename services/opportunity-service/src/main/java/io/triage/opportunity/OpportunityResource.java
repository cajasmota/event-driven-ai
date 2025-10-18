package io.triage.opportunity;

import io.triage.common.entities.OpportunityEntity;
import jakarta.inject.Inject;
import jakarta.ws.rs.*;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import org.bson.types.ObjectId;

import java.net.URI;
import java.util.List;

@Path("/api/opportunities")
@Produces(MediaType.APPLICATION_JSON)
@Consumes(MediaType.APPLICATION_JSON)
public class OpportunityResource {

    @Inject
    OpportunityRepository repository;

    @GET
    public List<OpportunityEntity> list() {
        return repository.listAll();
    }

    @GET
    @Path("/{id}")
    public OpportunityEntity get(@PathParam("id") String id) {
        return repository.findById(new ObjectId(id));
    }

    @POST
    public Response create(OpportunityEntity entity) {
        repository.persist(entity);
        return Response.created(URI.create("/api/opportunities/" + entity.id.toString())).entity(entity).build();
    }

    @PUT
    @Path("/{id}")
    public Response update(@PathParam("id") String id, OpportunityEntity update) {
        OpportunityEntity existing = repository.findById(new ObjectId(id));
        if (existing == null) throw new NotFoundException();
        existing.correlationId = update.correlationId;
        existing.feedbackCorrelationId = update.feedbackCorrelationId;
        existing.customerId = update.customerId;
        existing.customerEmail = update.customerEmail;
        existing.customerName = update.customerName;
        existing.leadScore = update.leadScore;
        existing.sourceFeedbackId = update.sourceFeedbackId;
        existing.notes = update.notes;
        existing.reason = update.reason;
        existing.createdAt = update.createdAt;
        repository.update(existing);
        return Response.ok(existing).build();
    }

    @DELETE
    @Path("/{id}")
    public void delete(@PathParam("id") String id) {
        repository.deleteById(new ObjectId(id));
    }
}
