package io.triage.broadcaster.model;

import io.quarkus.mongodb.panache.common.MongoEntity;
import org.bson.types.ObjectId;

import java.time.Instant;

@MongoEntity(collection = "otel_spans_raw")
public class OtelSpanRaw {
    public ObjectId id;
    public Instant receivedAt;
    public String topic;
    public byte[] payload; // OTLP protobuf bytes
}
