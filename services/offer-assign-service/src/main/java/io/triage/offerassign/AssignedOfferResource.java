package io.triage.offerassign;

import io.triage.common.entities.AssignedOfferEntity;
import jakarta.inject.Inject;
import jakarta.ws.rs.*;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import org.bson.types.ObjectId;

import java.net.URI;
import java.util.List;

@Path("/api/assigned-offers")
@Produces(MediaType.APPLICATION_JSON)
@Consumes(MediaType.APPLICATION_JSON)
public class AssignedOfferResource {

    @Inject
    AssignedOfferRepository repository;

    @GET
    public List<AssignedOfferEntity> list() {
        return repository.listAll();
    }

    @GET
    @Path("/{id}")
    public AssignedOfferEntity get(@PathParam("id") String id) {
        return repository.findById(new ObjectId(id));
    }

    @POST
    public Response create(AssignedOfferEntity entity) {
        repository.persist(entity);
        return Response.created(URI.create("/api/assigned-offers/" + entity.id.toString())).entity(entity).build();
    }

    @PUT
    @Path("/{id}")
    public Response update(@PathParam("id") String id, AssignedOfferEntity update) {
        AssignedOfferEntity existing = repository.findById(new ObjectId(id));
        if (existing == null) throw new NotFoundException();
        existing.correlationId = update.correlationId;
        existing.feedbackCorrelationId = update.feedbackCorrelationId;
        existing.customerId = update.customerId;
        existing.offerCode = update.offerCode;
        existing.customerEmail = update.customerEmail;
        existing.assignmentDate = update.assignmentDate;
        existing.reason = update.reason;
        repository.update(existing);
        return Response.ok(existing).build();
    }

    @DELETE
    @Path("/{id}")
    public void delete(@PathParam("id") String id) {
        repository.deleteById(new ObjectId(id));
    }
}
