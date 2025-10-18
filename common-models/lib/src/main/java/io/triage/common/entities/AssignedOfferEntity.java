package io.triage.common.entities;

import io.quarkus.mongodb.panache.common.MongoEntity;
import io.quarkus.mongodb.panache.PanacheMongoEntity;

import java.time.Instant;

@MongoEntity(collection = "assigned_offers")
public class AssignedOfferEntity extends PanacheMongoEntity {
    public String correlationId;
    public String feedbackCorrelationId; // link to originating feedback
    public String customerId;            // from feedback
    public String offerCode;
    public String customerEmail;
    public Instant assignmentDate;
    public String reason;
}
