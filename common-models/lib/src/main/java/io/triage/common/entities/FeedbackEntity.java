package io.triage.common.entities;

import io.quarkus.mongodb.panache.common.MongoEntity;
import io.quarkus.mongodb.panache.PanacheMongoEntity;

import java.time.Instant;

@MongoEntity(collection = "feedback")
public class FeedbackEntity extends PanacheMongoEntity {
    public String correlationId;
    public String customerId;
    public String product;
    public Integer rating;
    public String comment;
    public Instant timestamp;
    public Boolean isSpam;
}
