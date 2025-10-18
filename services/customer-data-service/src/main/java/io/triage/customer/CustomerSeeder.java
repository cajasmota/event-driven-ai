package io.triage.customer;

import io.quarkus.runtime.StartupEvent;
import io.triage.common.entities.CustomerEntity;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.enterprise.event.Observes;
import jakarta.inject.Inject;
import net.datafaker.Faker;

import java.math.BigDecimal;
import java.util.Locale;
import java.util.Random;

@ApplicationScoped
public class CustomerSeeder {

    @Inject
    CustomerRepository repository;

    void onStart(@Observes StartupEvent ev) {
        if (repository.count() >= 20) {
            return; // already seeded
        }
        Faker faker = new Faker(Locale.ENGLISH);
        Random rnd = new Random();

        // Create 1 VIP explicitly
        CustomerEntity vip = new CustomerEntity();
        vip.correlationId = "seed-vip-" + System.currentTimeMillis();
        vip.email = "vip." + faker.internet().emailAddress();
        vip.name = faker.name().fullName();
        vip.status = "VIP";
        vip.lifetimeValue = BigDecimal.valueOf(10000 + rnd.nextInt(90000));
        repository.persist(vip);

        int target = 20 + rnd.nextInt(11); // 20..30
        for (int i = 0; i < target - 1; i++) {
            CustomerEntity c = new CustomerEntity();
            c.correlationId = "seed-" + System.nanoTime();
            c.email = faker.internet().emailAddress();
            c.name = faker.name().fullName();
            c.status = rnd.nextDouble() < 0.15 ? "VIP" : (rnd.nextDouble() < 0.5 ? "ACTIVE" : "NEW");
            c.lifetimeValue = BigDecimal.valueOf(1000 + rnd.nextInt(50000));
            repository.persist(c);
        }
    }
}
