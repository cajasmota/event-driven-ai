package io.triage.followup;

import io.triage.common.entities.FollowupTaskEntity;
import jakarta.inject.Inject;
import jakarta.ws.rs.*;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import org.bson.types.ObjectId;

import java.net.URI;
import java.util.List;

@Path("/api/followups")
@Produces(MediaType.APPLICATION_JSON)
@Consumes(MediaType.APPLICATION_JSON)
public class FollowupTaskResource {

    @Inject
    FollowupTaskRepository repository;

    @GET
    public List<FollowupTaskEntity> list() {
        return repository.listAll();
    }

    @GET
    @Path("/{id}")
    public FollowupTaskEntity get(@PathParam("id") String id) {
        return repository.findById(new ObjectId(id));
    }

    @POST
    public Response create(FollowupTaskEntity entity) {
        repository.persist(entity);
        return Response.created(URI.create("/api/followups/" + entity.id.toString())).entity(entity).build();
    }

    @PUT
    @Path("/{id}")
    public Response update(@PathParam("id") String id, FollowupTaskEntity update) {
        FollowupTaskEntity existing = repository.findById(new ObjectId(id));
        if (existing == null) throw new NotFoundException();
        existing.correlationId = update.correlationId;
        existing.feedbackCorrelationId = update.feedbackCorrelationId;
        existing.customerId = update.customerId;
        existing.customerEmail = update.customerEmail;
        existing.customerName = update.customerName;
        existing.assignedTo = update.assignedTo;
        existing.priority = update.priority;
        existing.notes = update.notes;
        existing.creationTimestamp = update.creationTimestamp;
        repository.update(existing);
        return Response.ok(existing).build();
    }

    @DELETE
    @Path("/{id}")
    public void delete(@PathParam("id") String id) {
        repository.deleteById(new ObjectId(id));
    }
}
