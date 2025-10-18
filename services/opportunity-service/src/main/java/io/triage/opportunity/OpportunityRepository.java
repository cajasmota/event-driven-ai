package io.triage.opportunity;

import io.quarkus.mongodb.panache.PanacheMongoRepository;
import io.triage.common.entities.OpportunityEntity;
import jakarta.enterprise.context.ApplicationScoped;

@ApplicationScoped
public class OpportunityRepository implements PanacheMongoRepository<OpportunityEntity> {
}
