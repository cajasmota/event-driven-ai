package io.triage.common.entities;

import io.quarkus.mongodb.panache.common.MongoEntity;
import io.quarkus.mongodb.panache.PanacheMongoEntity;

import java.math.BigDecimal;

@MongoEntity(collection = "offer_catalog")
public class OfferCatalogEntity extends PanacheMongoEntity {
    public String correlationId;
    public String offerCode;
    public String description;
    public BigDecimal value;
}
