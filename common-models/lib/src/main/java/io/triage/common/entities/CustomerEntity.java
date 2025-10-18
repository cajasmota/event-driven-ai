package io.triage.common.entities;

import io.quarkus.mongodb.panache.common.MongoEntity;
import io.quarkus.mongodb.panache.PanacheMongoEntity;

import java.math.BigDecimal;

@MongoEntity(collection = "customers")
public class CustomerEntity extends PanacheMongoEntity {
    public String correlationId;
    public String email;
    public String name;
    public String status; // e.g., "VIP"
    public BigDecimal lifetimeValue;
}
