package io.triage.customer;

import io.quarkus.mongodb.panache.PanacheMongoRepository;
import io.triage.common.entities.CustomerEntity;
import jakarta.enterprise.context.ApplicationScoped;

@ApplicationScoped
public class CustomerRepository implements PanacheMongoRepository<CustomerEntity> {
}
