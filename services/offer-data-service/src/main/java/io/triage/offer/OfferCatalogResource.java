package io.triage.offer;

import io.triage.common.entities.OfferCatalogEntity;
import jakarta.inject.Inject;
import jakarta.ws.rs.*;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import org.bson.types.ObjectId;

import java.net.URI;
import java.util.List;

@Path("/api/offers/catalog")
@Produces(MediaType.APPLICATION_JSON)
@Consumes(MediaType.APPLICATION_JSON)
public class OfferCatalogResource {

    @Inject
    OfferCatalogRepository repository;

    @GET
    public List<OfferCatalogEntity> list() {
        return repository.listAll();
    }

    @GET
    @Path("/{id}")
    public OfferCatalogEntity get(@PathParam("id") String id) {
        return repository.findById(new ObjectId(id));
    }

    @POST
    public Response create(OfferCatalogEntity offer) {
        repository.persist(offer);
        return Response.created(URI.create("/api/offers/catalog/" + offer.id.toString())).entity(offer).build();
    }

    @PUT
    @Path("/{id}")
    public Response update(@PathParam("id") String id, OfferCatalogEntity update) {
        OfferCatalogEntity existing = repository.findById(new ObjectId(id));
        if (existing == null) {
            throw new NotFoundException();
        }
        existing.correlationId = update.correlationId;
        existing.offerCode = update.offerCode;
        existing.description = update.description;
        existing.value = update.value;
        repository.update(existing);
        return Response.ok(existing).build();
    }

    @DELETE
    @Path("/{id}")
    public void delete(@PathParam("id") String id) {
        repository.deleteById(new ObjectId(id));
    }
}
