package io.triage.broadcaster.repo;

import io.quarkus.mongodb.panache.PanacheMongoRepository;
import io.triage.broadcaster.model.OtelSpanRaw;
import jakarta.enterprise.context.ApplicationScoped;

@ApplicationScoped
public class OtelSpanRawRepository implements PanacheMongoRepository<OtelSpanRaw> {
}
