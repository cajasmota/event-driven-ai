package io.triage.common.entities;

import io.quarkus.mongodb.panache.common.MongoEntity;
import io.quarkus.mongodb.panache.PanacheMongoEntity;

import java.time.Instant;

@MongoEntity(collection = "followup_tasks")
public class FollowupTaskEntity extends PanacheMongoEntity {
    public String correlationId;
    public String feedbackCorrelationId; // link to originating feedback
    // Customer context (optional but useful)
    public String customerId;
    public String customerEmail;
    public String customerName;
    public String assignedTo;
    public String priority;
    public String notes;
    public Instant creationTimestamp;
}
