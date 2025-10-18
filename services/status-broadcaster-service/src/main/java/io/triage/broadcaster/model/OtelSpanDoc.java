package io.triage.broadcaster.model;

import io.opentelemetry.proto.common.v1.AnyValue;
import io.opentelemetry.proto.common.v1.KeyValue;
import io.opentelemetry.proto.trace.v1.Span;
import io.quarkus.mongodb.panache.common.MongoEntity;
import org.bson.types.ObjectId;

import java.nio.ByteBuffer;
import java.time.Instant;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@MongoEntity(collection = "otel_spans")
public class OtelSpanDoc {
    public ObjectId id;

    public String traceId;
    public String spanId;
    public String parentSpanId;

    public String service;
    public String name;
    public Instant startTime;
    public Instant endTime;
    public String status; // OK|ERROR|UNSET

    public Map<String, Object> attributes;
    public List<Map<String, String>> links;

    public static OtelSpanDoc from(String service, Span s, Map<String, Object> resourceAttrs) {
        OtelSpanDoc d = new OtelSpanDoc();
        d.service = service != null ? service : "unknown-service";
        d.traceId = toHex(s.getTraceId().asReadOnlyByteBuffer());
        d.spanId = toHex(s.getSpanId().asReadOnlyByteBuffer());
        d.parentSpanId = toHex(s.getParentSpanId().asReadOnlyByteBuffer());
        d.name = s.getName();
        d.startTime = toInstant(s.getStartTimeUnixNano());
        d.endTime = toInstant(s.getEndTimeUnixNano());
        d.status = s.hasStatus() ? s.getStatus().getCode().name() : "UNSET";

        d.attributes = new HashMap<>();
        if (resourceAttrs != null) d.attributes.putAll(resourceAttrs);
        for (KeyValue kv : s.getAttributesList()) {
            if (kv.hasValue()) putAttr(d.attributes, kv.getKey(), kv.getValue());
        }
        // Links
        d.links = new ArrayList<>();
        for (Span.Link ln : s.getLinksList()) {
            Map<String, String> m = new HashMap<>();
            m.put("traceId", toHex(ln.getTraceId().asReadOnlyByteBuffer()));
            m.put("spanId", toHex(ln.getSpanId().asReadOnlyByteBuffer()));
            d.links.add(m);
        }
        return d;
    }

    public Map<String, Object> toUiEvent() {
        Map<String, Object> out = new HashMap<>();
        out.put("type", "OTEL_SPAN");
        out.put("correlationId", traceId);
        out.put("service", service);
        out.put("opLabel", name);
        out.put("spanId", spanId);
        out.put("parentSpanId", parentSpanId);
        out.put("startTime", startTime != null ? startTime.toEpochMilli() : null);
        out.put("endTime", endTime != null ? endTime.toEpochMilli() : null);
        out.put("status", status);
        out.put("attrs", attributes);
        if (links != null && !links.isEmpty()) out.put("links", links);
        return out;
    }

    private static Instant toInstant(long unixNanos) {
        if (unixNanos <= 0) return null;
        long seconds = unixNanos / 1_000_000_000L;
        long nanos = unixNanos % 1_000_000_000L;
        return Instant.ofEpochSecond(seconds, nanos);
    }

    private static String toHex(ByteBuffer buf) {
        if (buf == null) return null;
        ByteBuffer b = buf.slice();
        StringBuilder sb = new StringBuilder();
        while (b.hasRemaining()) {
            sb.append(String.format("%02x", b.get()));
        }
        String hex = sb.toString();
        return hex.isEmpty() ? null : hex;
    }

    private static void putAttr(Map<String, Object> m, String key, AnyValue v) {
        switch (v.getValueCase()) {
            case STRING_VALUE -> m.put(key, v.getStringValue());
            case BOOL_VALUE -> m.put(key, v.getBoolValue());
            case INT_VALUE -> m.put(key, v.getIntValue());
            case DOUBLE_VALUE -> m.put(key, v.getDoubleValue());
            case ARRAY_VALUE -> {
                List<Object> arr = new ArrayList<>();
                v.getArrayValue().getValuesList().forEach(elem -> putAttrArray(arr, elem));
                m.put(key, arr);
            }
            case KVLIST_VALUE -> {
                Map<String, Object> obj = new HashMap<>();
                v.getKvlistValue().getValuesList().forEach(kv -> putAttr(obj, kv.getKey(), kv.getValue()));
                m.put(key, obj);
            }
            default -> {}
        }
    }

    private static void putAttrArray(List<Object> arr, AnyValue v) {
        switch (v.getValueCase()) {
            case STRING_VALUE -> arr.add(v.getStringValue());
            case BOOL_VALUE -> arr.add(v.getBoolValue());
            case INT_VALUE -> arr.add(v.getIntValue());
            case DOUBLE_VALUE -> arr.add(v.getDoubleValue());
            default -> {}
        }
    }
}
