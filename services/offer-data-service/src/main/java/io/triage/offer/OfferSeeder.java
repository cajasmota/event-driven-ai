package io.triage.offer;

import io.quarkus.runtime.StartupEvent;
import io.triage.common.entities.OfferCatalogEntity;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.enterprise.event.Observes;
import jakarta.inject.Inject;

import java.math.BigDecimal;

@ApplicationScoped
public class OfferSeeder {

    @Inject
    OfferCatalogRepository repository;

    void onStart(@Observes StartupEvent ev) {
        long current = repository.count();
        if (current >= 5) {
            return; // already seeded
        }

        for (int i = 1; i <= 5; i++) {
            int discount = i *10;
            OfferCatalogEntity offer = new OfferCatalogEntity();
            offer.correlationId = "seed-offer-" + System.nanoTime();
            offer.offerCode = "OFF-" + discount;
            offer.description = discount + "% discount";
            offer.value = BigDecimal.valueOf(discount);
            repository.persist(offer);
        }
    }
}

