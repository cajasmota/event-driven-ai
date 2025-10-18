package io.triage.broadcaster.rest;

import com.fasterxml.jackson.databind.ObjectMapper;
import io.triage.broadcaster.model.OtelSpanDoc;
import io.triage.broadcaster.repo.OtelSpanDocRepository;
import jakarta.inject.Inject;
import jakarta.ws.rs.*;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Path("/api/otel/traces")
@Produces(MediaType.APPLICATION_JSON)
@Consumes(MediaType.APPLICATION_JSON)
public class OtelSpanResource {

    @Inject
    OtelSpanDocRepository repo;

    @Inject
    ObjectMapper mapper;

    @GET
    @Path("/{traceId}")
    public Response byTrace(@PathParam("traceId") String traceId) {
        if (traceId == null || traceId.isBlank()) return Response.status(400).entity(Map.of("error","traceId required")).build();
        List<OtelSpanDoc> docs = repo.find("traceId", traceId).list();
        List<Map<String,Object>> ui = docs.stream().map(OtelSpanDoc::toUiEvent).collect(Collectors.toList());
        return Response.ok(ui).build();
    }

    @GET
    public Response byWindow(@QueryParam("since") Long sinceMs, @QueryParam("until") Long untilMs) {
        if (sinceMs == null || untilMs == null) return Response.status(400).entity(Map.of("error","since and until (ms) required")).build();
        Instant since = Instant.ofEpochMilli(sinceMs);
        Instant until = Instant.ofEpochMilli(untilMs);
        List<OtelSpanDoc> docs = repo.find("startTime >= ?1 and startTime <= ?2", since, until).list();
        List<Map<String,Object>> ui = docs.stream().map(OtelSpanDoc::toUiEvent).collect(Collectors.toList());
        return Response.ok(ui).build();
    }
}
