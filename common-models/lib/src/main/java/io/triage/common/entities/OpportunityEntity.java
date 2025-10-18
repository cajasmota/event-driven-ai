package io.triage.common.entities;

import io.quarkus.mongodb.panache.common.MongoEntity;
import io.quarkus.mongodb.panache.PanacheMongoEntity;

@MongoEntity(collection = "opportunities")
public class OpportunityEntity extends PanacheMongoEntity {
    public String correlationId;
    public String feedbackCorrelationId; // link to originating feedback
    public String customerId;
    public String customerEmail;
    public String customerName;
    public Integer leadScore;
    public String sourceFeedbackId;
    public String notes;
    public String reason;
    public java.time.Instant createdAt;
}
