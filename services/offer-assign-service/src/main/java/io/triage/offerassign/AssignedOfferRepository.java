package io.triage.offerassign;

import io.quarkus.mongodb.panache.PanacheMongoRepository;
import io.triage.common.entities.AssignedOfferEntity;
import jakarta.enterprise.context.ApplicationScoped;

@ApplicationScoped
public class AssignedOfferRepository implements PanacheMongoRepository<AssignedOfferEntity> {
}
