package io.triage.broadcaster.consumer;

import com.fasterxml.jackson.databind.ObjectMapper;
import io.triage.broadcaster.model.OtelSpanRaw;
import io.triage.broadcaster.repo.OtelSpanRawRepository;
import io.triage.broadcaster.websocket.OtelWsSessionRegistry;
import io.triage.broadcaster.model.OtelSpanDoc;
import io.triage.broadcaster.repo.OtelSpanDocRepository;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import org.eclipse.microprofile.reactive.messaging.Incoming;
import org.eclipse.microprofile.reactive.messaging.Message;
import io.opentelemetry.proto.collector.trace.v1.ExportTraceServiceRequest;
import io.opentelemetry.proto.trace.v1.Span;
import io.opentelemetry.proto.common.v1.KeyValue;
import io.opentelemetry.proto.trace.v1.ResourceSpans;
import io.smallrye.reactive.messaging.kafka.api.IncomingKafkaRecordMetadata;
import com.google.protobuf.ByteString;

import java.time.Instant;
import java.util.HashMap;
import java.util.HashSet;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.CompletionStage;
import java.util.concurrent.ConcurrentHashMap;

@ApplicationScoped
public class OtelTraceConsumer {

    @Inject
    ObjectMapper mapper;

    @Inject
    OtelSpanRawRepository repo;

    @Inject
    OtelSpanDocRepository docRepo;

    // Keep traceIds that contain a 'feedback.process' span for a short time window,
    // so that spans arriving in subsequent OTLP batches are still included.
    private static final long TRACE_TTL_MS = 5 * 60 * 1000; // 5 minutes
    private static final ConcurrentHashMap<ByteString, Long> interestingTraceIdsCache = new ConcurrentHashMap<>();

    @Incoming("otel-trace-in")
    public CompletionStage<Void> onOtelSpanBytes(Message<byte[]> msg) {
        try {
            byte[] payload = msg.getPayload();
            // Persist raw for replay/parsing later
            OtelSpanRaw doc = new OtelSpanRaw();
            doc.receivedAt = Instant.now();
            doc.payload = payload;
            // topic retrieval optional; not all metadata available across connectors
            try {
                IncomingKafkaRecordMetadata<?, ?> meta = msg.getMetadata()
                        .get(IncomingKafkaRecordMetadata.class)
                        .orElse(null);
                doc.topic = (meta != null && meta.getTopic() != null) ? meta.getTopic() : "otel-trace-spans";
            } catch (Throwable ignored) {
                doc.topic = "otel-trace-spans";
            }
            repo.persist(doc);

            // Parse and broadcast structured spans
            if (payload != null && payload.length > 0) {
                ExportTraceServiceRequest req = ExportTraceServiceRequest.parseFrom(payload);
                long nowMs = System.currentTimeMillis();
                // Cleanup expired entries from cache
                interestingTraceIdsCache.entrySet().removeIf(e -> e.getValue() < nowMs);

                // First pass: collect traceIds that include a span named "feedback.process"
                Set<ByteString> interestingTraceIds = new HashSet<>();
                for (ResourceSpans rs : req.getResourceSpansList()) {
                    for (var ss : rs.getScopeSpansList()) {
                        for (Span s : ss.getSpansList()) {
                            if ("feedback.process".equals(s.getName())) {
                                ByteString tid = s.getTraceId();
                                interestingTraceIds.add(tid);
                                interestingTraceIdsCache.put(tid, nowMs + TRACE_TTL_MS);
                            }
                        }
                    }
                }
                // Combine cached interesting traceIds with those found in this batch
                if (!interestingTraceIdsCache.isEmpty()) {
                    interestingTraceIds.addAll(interestingTraceIdsCache.keySet());
                }

                // Expand: include spans whose links reference any interesting traceId (e.g., Kafka consume spans link to produce spans)
                // Do a small fixed-point iteration to catch transitive linkages within the batch
                boolean grew;
                int iter = 0;
                do {
                    grew = false;
                    iter++;
                    for (ResourceSpans rs : req.getResourceSpansList()) {
                        for (var ss : rs.getScopeSpansList()) {
                            for (Span s : ss.getSpansList()) {
                                if (interestingTraceIds.contains(s.getTraceId())) {
                                    continue;
                                }
                                boolean linksInteresting = s.getLinksList().stream().anyMatch(link -> interestingTraceIds.contains(link.getTraceId()));
                                if (linksInteresting) {
                                    interestingTraceIds.add(s.getTraceId());
                                    grew = true;
                                }
                            }
                        }
                    }
                } while (grew && iter < 3);

                // Second pass: emit all spans whose traceId is in the interesting set
                for (ResourceSpans rs : req.getResourceSpansList()) {
                    String service = extractServiceName(rs);
                    // Skip spans produced by this service to avoid echo/noise
                    if ("status-broadcaster-service".equals(service)) {
                        continue;
                    }
                    var resourceAttrs = toAttrMap(rs.getResource().getAttributesList());
                    for (var ss : rs.getScopeSpansList()) {
                        for (Span s : ss.getSpansList()) {
                            if (!interestingTraceIds.contains(s.getTraceId())) {
                                continue;
                            }
                            OtelSpanDoc spanDoc = OtelSpanDoc.from(service, s, resourceAttrs);
                            docRepo.persist(spanDoc);
                            Map<String, Object> out = spanDoc.toUiEvent();
                            OtelWsSessionRegistry.broadcast(toJson(out));
                        }
                    }
                }
            }
            return msg.ack();
        } catch (Exception e) {
            return msg.nack(e);
        }
    }

    private String toJson(Object o) {
        try { return mapper.writeValueAsString(o); } catch (Exception e) { return "{}"; }
    }

    private static Map<String, Object> toAttrMap(java.util.List<KeyValue> list) {
        Map<String, Object> m = new HashMap<>();
        for (KeyValue kv : list) {
            if (kv.hasValue()) {
                var v = kv.getValue();
                switch (v.getValueCase()) {
                    case STRING_VALUE -> m.put(kv.getKey(), v.getStringValue());
                    case BOOL_VALUE -> m.put(kv.getKey(), v.getBoolValue());
                    case INT_VALUE -> m.put(kv.getKey(), v.getIntValue());
                    case DOUBLE_VALUE -> m.put(kv.getKey(), v.getDoubleValue());
                    default -> {}
                }
            }
        }
        return m;
    }

    private static String extractServiceName(ResourceSpans rs) {
        for (KeyValue kv : rs.getResource().getAttributesList()) {
            if ("service.name".equals(kv.getKey()) && kv.hasValue()) {
                return kv.getValue().getStringValue();
            }
        }
        return "unknown-service";
    }
}
