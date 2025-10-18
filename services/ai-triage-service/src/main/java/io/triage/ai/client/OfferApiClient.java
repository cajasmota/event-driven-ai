package io.triage.ai.client;

import io.triage.common.entities.OfferCatalogEntity;
import jakarta.ws.rs.GET;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.core.MediaType;
import org.eclipse.microprofile.rest.client.inject.RegisterRestClient;

@Path("/api/offers")
@RegisterRestClient(configKey = "offer-api")
public interface OfferApiClient {

    @GET
    @Path("/catalog")
    @Produces(MediaType.APPLICATION_JSON)
    OfferCatalogEntity[] listCatalog();
}
