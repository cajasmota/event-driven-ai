package io.triage.followup;

import io.quarkus.mongodb.panache.PanacheMongoRepository;
import io.triage.common.entities.FollowupTaskEntity;
import jakarta.enterprise.context.ApplicationScoped;

@ApplicationScoped
public class FollowupTaskRepository implements PanacheMongoRepository<FollowupTaskEntity> {
}
