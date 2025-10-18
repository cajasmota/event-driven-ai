package io.triage.broadcaster.repo;

import io.quarkus.mongodb.panache.PanacheMongoRepository;
import io.triage.broadcaster.model.OtelSpanDoc;
import jakarta.enterprise.context.ApplicationScoped;

@ApplicationScoped
public class OtelSpanDocRepository implements PanacheMongoRepository<OtelSpanDoc> {
}
