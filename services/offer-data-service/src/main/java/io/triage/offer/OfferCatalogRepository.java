package io.triage.offer;

import io.quarkus.mongodb.panache.PanacheMongoRepository;
import io.triage.common.entities.OfferCatalogEntity;
import jakarta.enterprise.context.ApplicationScoped;

@ApplicationScoped
public class OfferCatalogRepository implements PanacheMongoRepository<OfferCatalogEntity> {
}
