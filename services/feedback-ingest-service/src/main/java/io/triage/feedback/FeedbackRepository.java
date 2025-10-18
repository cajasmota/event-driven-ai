package io.triage.feedback;

import io.quarkus.mongodb.panache.PanacheMongoRepository;
import io.triage.common.entities.FeedbackEntity;
import jakarta.enterprise.context.ApplicationScoped;

@ApplicationScoped
public class FeedbackRepository implements PanacheMongoRepository<FeedbackEntity> {
}
