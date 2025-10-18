package io.triage.broadcaster.config;

import com.mongodb.client.MongoClient;
import com.mongodb.client.MongoCollection;
import com.mongodb.client.MongoDatabase;
import com.mongodb.client.model.IndexOptions;
import jakarta.annotation.PostConstruct;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import org.bson.Document;

/**
 * Ensures indexes exist for OTEL span collections used by the broadcaster.
 */
@ApplicationScoped
public class MongoIndexInitializer {

    @Inject
    MongoClient mongoClient;

    private MongoDatabase db() {
        // Quarkus Panache defaults to the configured database; use the default client database
        // If a named database is configured, adapt this method accordingly
        return mongoClient.getDatabase(System.getProperty("quarkus.mongodb.database", "event-driven-ai"));
    }

    @PostConstruct
    void initIndexes() {
        MongoDatabase db = db();
        // otel_spans: indexes on traceId and startTime
        ensureIndex(db, "otel_spans", new Document("traceId", 1), new IndexOptions().name("idx_traceId_asc"));
        ensureIndex(db, "otel_spans", new Document("startTime", 1), new IndexOptions().name("idx_startTime_asc"));
        // otel_spans_raw: optional time index if needed later
    }

    private void ensureIndex(MongoDatabase db, String collection, Document keys, IndexOptions options) {
        MongoCollection<Document> col = db.getCollection(collection);
        try {
            col.createIndex(keys, options);
        } catch (Exception ignored) {
            // index may already exist; ignore
        }
    }
}
