import type { OtelUiEvent } from "@/store/otel";

export type BranchKey = string; // `${branchId}:${service}`

export type InternalOpKind = "START" | "ACTION" | "COMPLETE" | "WARN" | "END" | "PUB" | "RECV";

export type InternalOp = {
    id: string;
    kind: InternalOpKind;
    service: string;
    label: string;
    ts: number;
    parent?: string | null;
    branchKey?: BranchKey;
};

export type HttpSpan = {
    id: string;           // method:endpoint:target
    parent: string;       // internal op id
    service: string;      // source
    targetService: string;
    method: string;
    endpoint: string;
    status?: number;
    tsFirst: number;
};

export type KafkaSpan = {
    id: string;           // topic:op
    parent: string;       // internal op id
    service: string;
    operation: "publish" | "receive";
    topic: string;
    group?: string;
    targetService?: string;
    tsFirst: number;
};

export type DbSpan = {
    id: string;           // collection:op
    parent: string;       // internal op id
    service: string;
    operation: string;    // insert/find/update/delete/command
    collection?: string;
    tsFirst: number;
};

export type ToolSpan = {
    id: string;
    parent: string;
    service: string;
    toolName: string;
    tsFirst: number;
};

export type LlmSpan = {
    id: string;
    parent: string;
    service: string;
    model: string;
    usage?: { prompt?: number; completion?: number; cost?: string };
    finishReason?: string;
    tsFirst: number;
};

export type EventTree = {
    internals: Map<string, InternalOp>;
    http: Map<string, HttpSpan>;
    kafka: Map<string, KafkaSpan>;
    db: Map<string, DbSpan>;
    tool: Map<string, ToolSpan>;
    llm: Map<string, LlmSpan>;
    children: Map<string, string[]>; // internal -> child ids
    endId?: string;
    animateEdgeId?: string;
    activeIds: Set<string>;
    serialOrder: string[];
    serialEdgeIds: Set<string>;
    kafkaPublishToRecv?: Map<string, string>; // kafka publish span id -> recv internal id
};

const svcKey = (s?: string) => (s || "").toLowerCase();

export function serviceColors(svc?: string) {
    const name = svcKey(svc);
    const presets: Record<string, { primary: string; primaryText: string; border: string; softBg: string; icon: string; tagBg: string; tagText: string }> = {
        "ai-triage-service": { primary: "#0ea5e9", primaryText: "#0b4a6f", border: "#bae6fd", softBg: "#e0f2fe", icon: "#0284c7", tagBg: "#e0f2fe", tagText: "#075985" },
        "offer-assign-service": { primary: "#34d399", primaryText: "#065f46", border: "#bbf7d0", softBg: "#dcfce7", icon: "#059669", tagBg: "#dcfce7", tagText: "#065f46" },
        "opportunity-service": { primary: "#f59e0b", primaryText: "#7c2d12", border: "#fde68a", softBg: "#fef3c7", icon: "#d97706", tagBg: "#fef3c7", tagText: "#7c2d12" },
        "followup-task-service": { primary: "#a78bfa", primaryText: "#4c1d95", border: "#ddd6fe", softBg: "#ede9fe", icon: "#7c3aed", tagBg: "#ede9fe", tagText: "#4c1d95" },
        "feedback-ingest-service": { primary: "#60a5fa", primaryText: "#1e3a8a", border: "#bfdbfe", softBg: "#dbeafe", icon: "#2563eb", tagBg: "#dbeafe", tagText: "#1e3a8a" },
        "customer-data-service": { primary: "#22c55e", primaryText: "#14532d", border: "#bbf7d0", softBg: "#dcfce7", icon: "#16a34a", tagBg: "#dcfce7", tagText: "#14532d" },
        "offer-data-service": { primary: "#f472b6", primaryText: "#831843", border: "#fbcfe8", softBg: "#fce7f3", icon: "#db2777", tagBg: "#fce7f3", tagText: "#831843" },
    };
    if (presets[name]) return presets[name];
    let h = 0; for (let i = 0; i < name.length; i++) { h = (h * 31 + name.charCodeAt(i)) >>> 0; }
    const hues = [200, 160, 260, 20, 120, 330, 280, 45];
    const hue = hues[h % hues.length];
    return {
        primary: `hsl(${hue} 80% 60%)`,
        primaryText: `hsl(${hue} 60% 25%)`,
        border: `hsl(${hue} 95% 80%)`,
        softBg: `hsl(${hue} 90% 95%)`,
        icon: `hsl(${hue} 70% 45%)`,
        tagBg: `hsl(${hue} 90% 92%)`,
        tagText: `hsl(${hue} 60% 22%)`,
    };
}

export function buildEventTree(events: OtelUiEvent[], step: number): EventTree {
    const slice = events.slice(0, step);
    // Build a causal (topological) order per correlationId using spanId/parentSpanId, then merge by earliest time
    const byCorr = new Map<string, { list: OtelUiEvent[]; minTs: number }>();
    for (let i = 0; i < slice.length; i++) {
        const e = slice[i];
        const key = e.correlationId || `no-corr:${i}`;
        const ts = Number(e.startTime ?? (e as any)._ts ?? i);
        const g = byCorr.get(key) || { list: [], minTs: ts };
        g.list.push(e);
        if (ts < g.minTs) g.minTs = ts;
        byCorr.set(key, g);
    }
    const topoSorted: OtelUiEvent[] = [];
    for (const [, grp] of byCorr.entries()) {
        const nodes = grp.list;
        // Map spanId -> node and compute indegree graph from parentSpanId
        const idMap = new Map<string, OtelUiEvent>();
        const indeg = new Map<string, number>();
        const children = new Map<string, string[]>();
        const idxMap = new Map<string, number>();
        nodes.forEach((e, idx) => { if (e.spanId) idMap.set(e.spanId, e); if (e.spanId) idxMap.set(e.spanId, idx); });
        for (const e of nodes) {
            const id = e.spanId || `@idx:${(nodes as any).indexOf(e)}`;
            if (!indeg.has(id)) indeg.set(id, 0);
        }
        for (const e of nodes) {
            const pid = e.parentSpanId;
            const cid = e.spanId || `@idx:${(nodes as any).indexOf(e)}`;
            if (pid && idMap.has(pid)) {
                indeg.set(cid, (indeg.get(cid) || 0) + 1);
                const arr = children.get(pid) || [];
                arr.push(cid);
                children.set(pid, arr);
            }
        }
        // Initialize queue with indeg==0
        const q: string[] = [];
        for (const [id, d] of indeg.entries()) if (d === 0) q.push(id);
        const getTs = (id: string) => {
            const e = id.startsWith("@idx:") ? nodes[Number(id.split(":")[1])] : idMap.get(id)!;
            return Number(e.startTime ?? (e as any)._ts ?? 0);
        };
        const getIdx = (id: string) => {
            const e = id.startsWith("@idx:") ? nodes[Number(id.split(":")[1])] : idMap.get(id)!;
            const i = nodes.indexOf(e);
            return i < 0 ? 0 : i;
        };
        q.sort((a, b) => getTs(a) - getTs(b) || getIdx(a) - getIdx(b));
        while (q.length) {
            const id = q.shift()!;
            const e = id.startsWith("@idx:") ? nodes[Number(id.split(":")[1])] : idMap.get(id)!;
            topoSorted.push(e);
            for (const c of (children.get(id) || [])) {
                indeg.set(c, (indeg.get(c) || 0) - 1);
                if (indeg.get(c) === 0) q.push(c);
            }
            q.sort((a, b) => getTs(a) - getTs(b) || getIdx(a) - getIdx(b));
        }
        // Fallback for any unvisited (cycles or missing ids): add by time then index
        if (topoSorted.length < nodes.length) {
            const seen = new Set(topoSorted);
            const rest = nodes.filter(e => !seen.has(e)).sort((a,b) => Number(a.startTime ?? (a as any)._ts ?? 0) - Number(b.startTime ?? (b as any)._ts ?? 0));
            topoSorted.push(...rest);
        }
    }
    // Merge groups by earliest time (stable)
    const ordered = [...topoSorted];
    const internals = new Map<string, InternalOp>();
    const http = new Map<string, HttpSpan>();
    const kafka = new Map<string, KafkaSpan>();
    const db = new Map<string, DbSpan>();
    const tool = new Map<string, ToolSpan>();
    const llm = new Map<string, LlmSpan>();
    const children = new Map<string, string[]>();

    const httpParentByBaseKey = new Map<string, string>(); // method:endpoint:target -> internal parent
    const lastInternalByCorr = new Map<string, string>(); // correlationId:service -> internal id
    const pubInternalByKey = new Map<string, string>(); // correlationId:topic -> internal id of publisher anchor
    const pubSpanIdByKey = new Map<string, string>(); // correlationId:topic -> kafka publish span id (baseKey)
    const kafkaPublishToRecv = new Map<string, string>(); // publish span id -> recv internal id
    const spanToInternal = new Map<string, string>(); // spanId -> internal id

    let animateEdgeId: string | undefined;

    let endId: string | undefined;

    const ensureChild = (pid: string, cid: string) => {
        const arr = children.get(pid) || [];
        if (!arr.includes(cid)) arr.push(cid);
        children.set(pid, arr);
    };

    const mkInternal = (id: string, kind: InternalOpKind, service: string, label: string, ts: number, parent?: string | null, branchKey?: string) => {
        if (!internals.has(id)) internals.set(id, { id, kind, service, label, ts, parent: parent ?? null, branchKey });
        return internals.get(id)!;
    };

    const addSerialStep = (label: string, service: string, ts: number, corrKey: string, parent: string | null) => {
        const stepId = `int-step-${internals.size}`;
        mkInternal(stepId, "ACTION", service, label, ts, parent, corrKey);
        if (parent) ensureChild(parent, stepId);
        lastInternalByCorr.set(corrKey, stepId);
        return stepId;
    };

    for (let i = 0; i < ordered.length; i++) {
        const e = ordered[i];
        const attrs = e as any;
        const edgeKind = (e.opLabel?.startsWith("tool.") ? "ACTION" : undefined) || (e.attrs as any)?.edgeKind || e.type;
        const service = e.service;
        const ts = e.startTime || e._ts;
        const corrKey = `${e.correlationId || ""}:${service}`;

        const ensureStartForInbound = (label: string) => {
            if (!lastInternalByCorr.has(corrKey)) {
                const intId = `int-${i}-start`;
                mkInternal(intId, "START", service, label || "START", ts, null, corrKey);
                lastInternalByCorr.set(corrKey, intId);
            }
            return lastInternalByCorr.get(corrKey)!;
        };

        // END sink
        if (edgeKind === "END") {
            const id = "END";
            mkInternal(id, "END", service || "END", e.opLabel || "End", ts, null);
            endId = id;
            continue;
        }

        // START/ACTION (explicit)
        if (edgeKind === "START" || edgeKind === "ACTION") {
            const intId = `int-${i}`;
            const parent: string | null = lastInternalByCorr.get(corrKey) ?? null;
            mkInternal(intId, edgeKind as InternalOpKind, service, e.opLabel || edgeKind, ts, parent, corrKey);
            if (parent) ensureChild(parent, intId);
            lastInternalByCorr.set(corrKey, intId);
            if (e.spanId) spanToInternal.set(e.spanId, intId);
            continue;
        }

        // COMPLETE/WARN
        if (edgeKind === "COMPLETE" || edgeKind === "WARN") {
            const intId = `int-${i}`;
            const parent: string | null = (lastInternalByCorr.get(corrKey) ?? null);
            mkInternal(intId, edgeKind as InternalOpKind, service, e.opLabel || edgeKind, ts, parent);
            if (parent) ensureChild(parent, intId);
            lastInternalByCorr.set(corrKey, intId);
            if (e.spanId) spanToInternal.set(e.spanId, intId);
            continue;
        }

        // HTTP
        if (e.opLabel && (/GET |POST |PUT |DELETE |PATCH /).test(e.opLabel)) {
            const method = (e as any).attrs?.["http.request.method"] || e.opLabel.split(" ")[0];
            const endpoint = (e as any).attrs?.["url.path"] || e.opLabel.replace(/^\w+\s+/,'');
            const isInbound = (e.parentSpanId == null) && ((e as any).attrs?.["service.name"] === service);
            const targetService = isInbound
                ? ((e as any).attrs?.["server.address"] || "unknown")
                : ((e as any).attrs?.["service.name"] || "unknown");
            const baseKey = `${method}:${endpoint}:${targetService}`;
            let parent: string | null = httpParentByBaseKey.get(baseKey) ?? lastInternalByCorr.get(corrKey) ?? null;
            if (isInbound) {
                // Keep serial with existing internal if any; otherwise create a START
                parent = lastInternalByCorr.get(corrKey) ?? ensureStartForInbound(e.opLabel || "HTTP START");
            }
            httpParentByBaseKey.set(baseKey, parent || "");
            if (!http.has(baseKey)) {
                http.set(baseKey, { id: baseKey, parent: parent!, service, targetService, method, endpoint, status: (e as any).attrs?.["http.response.status_code"], tsFirst: ts });
                if (parent) ensureChild(parent, baseKey);
            }
            if (!animateEdgeId) animateEdgeId = `http-${baseKey}`;
            continue;
        }

        // Kafka (publish/receive)
        if ((e as any).attrs?.["messaging.system"] === "kafka" || (e.opLabel && /topic (publish|receive)/.test(e.opLabel))) {
            const opStr: string = ((e as any).attrs?.["messaging.operation"] as string) || e.opLabel || "";
            const isPublish = /publish/i.test(opStr);
            const topic: string = (e as any).attrs?.["messaging.destination.name"] || (e.opLabel?.split(" ")[0] ?? "");
            const baseKey = `${topic}:${isPublish ? "publish" : "receive"}`;
            let parent: string | null = lastInternalByCorr.get(corrKey) ?? null;
            // render Kafka span under current parent for visualization
            if (!isPublish) {
                // receiving service: link to publisher's parent if known
                const upstream = pubInternalByKey.get(`${e.correlationId || ""}:${topic}`) || null;
                if (upstream) parent = upstream;
                // create a RECV internal in this consumer service to continue the chain
                const recvId = `int-${i}-recv`;
                mkInternal(recvId, "RECV", service, e.opLabel || "receive", ts, parent, corrKey);
                if (parent) ensureChild(parent, recvId);
                lastInternalByCorr.set(corrKey, recvId);
                if (e.spanId) spanToInternal.set(e.spanId, recvId);
                // Do NOT create an external Kafka RECEIVE node to avoid duplication
                // If a publish span was recorded for this topic, link publish -> recv for serial edge rendering
                const pubSpanId = pubSpanIdByKey.get(`${e.correlationId || ""}:${topic}`);
                if (pubSpanId) kafkaPublishToRecv.set(pubSpanId, recvId);
                // Animate the internal edge if possible
                if (!animateEdgeId && parent) animateEdgeId = `${parent}->${recvId}`;
                continue;
            }
            if (parent) {
                if (!kafka.has(baseKey)) {
                    kafka.set(baseKey, { id: baseKey, parent, service, operation: "publish", topic, tsFirst: ts });
                    ensureChild(parent, baseKey);
                }
                // record the current internal as the publisher anchor (no extra internal step)
                pubInternalByKey.set(`${e.correlationId || ""}:${topic}`, parent);
                pubSpanIdByKey.set(`${e.correlationId || ""}:${topic}`, baseKey);
                if (!animateEdgeId) animateEdgeId = `kafka-${baseKey}`;
            }
            continue;
        }

        // MongoDB (insert/find/update/delete) — parse collection from mongodb.command if present
        if ((e as any).attrs?.["mongodb.command"] || (e.opLabel && /(insert|find|update|delete)/.test(e.opLabel))) {
            const cmd = String((e as any).attrs?.["mongodb.command"] || "");
            const opMatch = cmd.match(/"(insert|find|update|delete)"\s*:\s*"([^"]+)"/) || e.opLabel?.match(/(insert|find|update|delete)/);
            const op = (opMatch ? opMatch[1] : "command").toLowerCase();
            const collection = (opMatch && (opMatch as any)[2]) ? (opMatch as any)[2] : undefined;
            const parent: string | null = lastInternalByCorr.get(corrKey) ?? null;
            const spanId = `${collection ?? "db"}:${op}`;
            if (parent) {
                if (!db.has(spanId)) {
                    db.set(spanId, { id: spanId, parent, service, operation: op, collection, tsFirst: ts });
                    ensureChild(parent, spanId);
                }
                if (!animateEdgeId) animateEdgeId = `db-${spanId}`;
            }
            continue;
        }

        // Tool
        if (e.opLabel && /^tool\./.test(e.opLabel)) {
            const toolName = e.opLabel.replace(/^tool\./, "");
            const parent = lastInternalByCorr.get(corrKey) || null;
            const id = `tool-${toolName}`;
            if (parent) {
                if (!tool.has(id)) {
                    tool.set(id, { id, parent, service, toolName, tsFirst: ts });
                    ensureChild(parent, id);
                }
                if (!animateEdgeId) animateEdgeId = `tool-${id}`;
            }
            continue;
        }

        // LLM
        if (e.opLabel && /^completion /.test(e.opLabel)) {
            const model = (e as any).attrs?.["gen_ai.request.model"] || e.opLabel.replace(/^completion\s+/ ,"");
            const parent = lastInternalByCorr.get(corrKey) ?? null;
            const id = `llm-${model}`;
            if (parent) {
                if (!llm.has(id)) {
                    llm.set(id, { id, parent, service, model, usage: { prompt: (e as any).attrs?.["gen_ai.usage.prompt_tokens"], completion: (e as any).attrs?.["gen_ai.usage.completion_tokens"], cost: (e as any).attrs?.["gen_ai.client.estimated_cost"] }, finishReason: (e as any).attrs?.["gen_ai.response.finish_reasons"], tsFirst: ts });
                    ensureChild(parent, id);
                }
                if (e.spanId) spanToInternal.set(e.spanId, id);
                if (!animateEdgeId) animateEdgeId = `llm-${id}`;
            }
            continue;
        }

        // Generic application span (e.g., feedback.process)
        // If the span is not classified above, but carries code.namespace/code.function, render it as an ACTION
        const ns = (e as any).attrs?.["code.namespace"] as string | undefined;
        const fn = (e as any).attrs?.["code.function"] as string | undefined;
        if ((ns || fn) && service) {
            // Ensure an inbound START exists for this service/correlation if none (typical for HTTP root)
            if (!lastInternalByCorr.has(corrKey)) {
                const startId = `int-${i}-start`;
                mkInternal(startId, "START", service, "START", ts, null, corrKey);
                lastInternalByCorr.set(corrKey, startId);
            }
            const parent: string | null = lastInternalByCorr.get(corrKey) ?? null;
            const intId = `int-${i}`;
            mkInternal(intId, "ACTION", service, e.opLabel || fn || "action", ts, parent, corrKey);
            if (parent) ensureChild(parent, intId);
            lastInternalByCorr.set(corrKey, intId);
            if (e.spanId) spanToInternal.set(e.spanId, intId);
            continue;
        }
    }

    // Derive a serial backbone chain for visualization (generic across events)
    const serialOrder: string[] = [];
    const serialEdgeIds = new Set<string>();
    // pick earliest START as root
    const starts = [...internals.values()].filter(op => op.kind === "START").sort((a,b) => a.ts - b.ts);
    if (starts.length) {
        let cur = starts[0].id;
        serialOrder.push(cur);
        // walk while we can find a plausible next internal
        const visited = new Set<string>([cur]);
        let guard = 0;
        while (guard++ < 100) {
            const childIds = children.get(cur) || [];
            // include common serial external edges from this step
            // HTTP (prefer the earliest HTTP child; typically inbound request at START)
            const httpChildren = childIds.filter(id => http.has(id));
            const httpPrimary = httpChildren.length ? httpChildren[0] : undefined;
            if (httpPrimary) serialEdgeIds.add(`http-edge-${httpPrimary}`);
            // DB insert (prefer only one insert per step)
            const dbChildren = childIds.filter(id => db.has(id));
            const dbInsert = dbChildren.find(id => (db.get(id)!.operation || "").toLowerCase() === "insert");
            if (dbInsert) serialEdgeIds.add(`db-edge-${dbInsert}`);
            // Kafka publish
            const kChildren = childIds.filter(id => kafka.has(id));
            const kPub = kChildren.find(id => kafka.get(id)!.operation === "publish");
            if (kPub) serialEdgeIds.add(`kafka-edge-${kPub}`);
            // Next internal preference: RECV then any internal by earliest ts
            const internalChildren = childIds.filter(id => internals.has(id));
            let next: string | undefined = internalChildren
                .map(id => internals.get(id)!)
                .sort((a,b) => a.ts - b.ts)
                .find(op => op.kind === "RECV")?.id;
            if (!next && internalChildren.length) {
                next = internalChildren
                    .map(id => internals.get(id)!)
                    .sort((a,b) => a.ts - b.ts)[0].id;
            }
            if (!next || visited.has(next)) break;
            serialEdgeIds.add(`${cur}->${next}`);
            serialOrder.push(next);
            visited.add(next);
            cur = next;
        }
    }

    // Active highlighting set (keep simple: all parents of animate edge)
    const activeIds = new Set<string>();
    if (animateEdgeId) {
        const [kind, key] = animateEdgeId.split("-");
        if (kind === "http" && http.has(key)) { activeIds.add(http.get(key)!.parent); }
        if (kind === "kafka" && kafka.has(key)) { activeIds.add(kafka.get(key)!.parent); }
        if (kind === "db" && db.has(key)) { activeIds.add(db.get(key)!.parent); }
    }

    return { internals, http, kafka, db, tool, llm, children, endId, animateEdgeId, activeIds, serialOrder, serialEdgeIds, kafkaPublishToRecv };
}
