package io.triage.customer;

import io.triage.common.entities.CustomerEntity;
import jakarta.inject.Inject;
import jakarta.ws.rs.*;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import org.bson.types.ObjectId;

import java.net.URI;
import java.util.List;

@Path("/api/customers")
@Produces(MediaType.APPLICATION_JSON)
@Consumes(MediaType.APPLICATION_JSON)
public class CustomerResource {

    @Inject
    CustomerRepository repository;

    @GET
    public List<CustomerEntity> list() {
        return repository.listAll();
    }

    @GET
    @Path("/{id}")
    public CustomerEntity get(@PathParam("id") String id) {
        return repository.findById(new ObjectId(id));
    }

    @POST
    public Response create(CustomerEntity customer) {
        repository.persist(customer);
        return Response.created(URI.create("/api/customers/" + customer.id.toString())).entity(customer).build();
    }

    @PUT
    @Path("/{id}")
    public Response update(@PathParam("id") String id, CustomerEntity update) {
        CustomerEntity existing = repository.findById(new ObjectId(id));
        if (existing == null) {
            throw new NotFoundException();
        }
        existing.correlationId = update.correlationId;
        existing.email = update.email;
        existing.name = update.name;
        existing.status = update.status;
        existing.lifetimeValue = update.lifetimeValue;
        repository.update(existing);
        return Response.ok(existing).build();
    }

    @DELETE
    @Path("/{id}")
    public void delete(@PathParam("id") String id) {
        repository.deleteById(new ObjectId(id));
    }
}
