"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import dayjs from "dayjs";
import { Card, Typography, Space, Tag, Table, Empty, Alert, Select, Button, Slider, Divider } from "antd";
import type { TableProps } from "antd";
import { useOtelWsStore } from "@/store/otel";
import type { OtelUiEvent, OtelWsState } from "@/store/otel";
import { ReactFlow, Background, BackgroundVariant, Controls, MiniMap, MarkerType, type Edge, type Node, type ReactFlowInstance } from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { AnimatedSvgEdge } from "@/components/animated-svg-edge";
import { nodeTypes } from "@/components/trace-v2/nodes";
import { buildEventTree, serviceColors } from "@/lib/trace-v2/builder";

const { Title, Text } = Typography;

export default function TraceV2Page() {
  const connected = useOtelWsStore((s: OtelWsState) => s.connected);
  const error = useOtelWsStore((s: OtelWsState) => s.error);
  const events = useOtelWsStore((s: OtelWsState) => s.events);
  const clear = useOtelWsStore((s: OtelWsState) => s.clear);

  const [filterTraceId, setFilterTraceId] = useState<string | undefined>(undefined);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(500);
  const [step, setStep] = useState(0);
  const rfRef = useRef<ReactFlowInstance | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Filter to chosen correlationId and sort by start time
  const filtered = useMemo<OtelUiEvent[]>(() => {
    const list = filterTraceId ? events.filter((e) => e.correlationId === filterTraceId) : events;
    const ts = (e: OtelUiEvent) => Number(e.startTime ?? e._ts ?? 0);
    return [...list].sort((a, b) => ts(a) - ts(b));
  }, [events, filterTraceId]);

  useEffect(() => { setStep(0); setPlaying(false); }, [filterTraceId]);

  // Auto-play
  useEffect(() => {
    if (!playing) { if (timerRef.current) clearTimeout(timerRef.current); timerRef.current = null; return; }
    if (step >= filtered.length) { setPlaying(false); return; }
    timerRef.current = setTimeout(() => setStep((s) => Math.min(s + 1, filtered.length)), speed);
    return () => { if (timerRef.current) clearTimeout(timerRef.current); timerRef.current = null; };
  }, [playing, step, speed, filtered.length]);

  // Build tree and transform to nodes/edges
  const { nodes, edges } = useMemo(() => {
    const tree = buildEventTree(filtered, step);

    // depth by walking parent chain among internals
    const depth = new Map<string, number>();
    const visitDepth = (id: string): number => {
      if (depth.has(id)) return depth.get(id)!;
      const op = tree.internals.get(id);
      if (!op || !op.parent || !tree.internals.has(op.parent)) { depth.set(id, 0); return 0; }
      const d = visitDepth(op.parent) + 1; depth.set(id, d); return d;
    };
    [...tree.internals.keys()].forEach(visitDepth);

    // Sibling order per parent
    const siblingIndex = new Map<string, number>();
    for (const [pid, arr] of tree.children.entries()) {
      const kindPriority = (id: string) => {
        if (tree.internals.has(id)) return 0;
        if (tree.http.has(id)) return 1;
        if (tree.db.has(id)) return 2;
        if (tree.kafka.has(id)) return 3;
        if (tree.tool.has(id)) return 4;
        if (tree.llm.has(id)) return 5;
        return 9;
      };
      const getTs = (id: string) => (
        tree.internals.get(id)?.ts ??
        tree.http.get(id)?.tsFirst ??
        tree.kafka.get(id)?.tsFirst ??
        tree.db.get(id)?.tsFirst ??
        tree.tool.get(id)?.tsFirst ??
        tree.llm.get(id)?.tsFirst ?? 0
      );
      const SKEW_MS = 10;
      const sorted = [...arr].sort((a, b) => {
        const ta = getTs(a);
        const tb = getTs(b);
        const dt = ta - tb;
        if (Math.abs(dt) > SKEW_MS) return dt;
        const pa = kindPriority(a);
        const pb = kindPriority(b);
        if (pa !== pb) return pa - pb;
        return a.localeCompare(b);
      });
      sorted.forEach((cid, idx) => siblingIndex.set(cid, idx));
    }

    const nodes: Node[] = [];
    const edges: Edge[] = [];
    const glowIds = new Set<string>(); // endpoints of the animated edge to glow
    const colWidth = 560; const rowHeight = 200;

    // We'll compute final column indices for internals and use them everywhere (internals and external children)
    const finalColumn = new Map<string, number>(); // internal id -> column index

    // Identify triage root (triage.onFeedback) and helper for tool detection
    let triageRootId: string | null = null;
    for (const [id, op] of tree.internals.entries()) {
      if (op.label === "triage.onFeedback") { triageRootId = id; break; }
    }
    const isTool = (op: any) => typeof op?.label === "string" && op.label.startsWith("tool.");

    // Normalize current-step id to actual edge ids to animate
    const computeAnimatedEdgeIds = (): Set<string> => {
      const out = new Set<string>();
      const aid = (tree.animateEdgeId || "").trim();
      if (!aid) return out;
      // If it's already an edge id
      if (aid.includes("->") || aid.includes("-edge-")) { out.add(aid); return out; }
      // If it's an internal node id, animate parent->node
      if (tree.internals.has(aid)) {
        const p = tree.internals.get(aid)!.parent;
        if (p && tree.internals.has(p)) out.add(`${p}->${aid}`);
      }
      // If it's an external node id, map to its edge id
      const mapPrefix = (prefix: string, edgePrefix: string) => {
        if (aid.startsWith(prefix)) { const rest = aid.slice(prefix.length); out.add(`${edgePrefix}${rest}`); }
      };
      mapPrefix("http-", "http-edge-");
      mapPrefix("kafka-", "kafka-edge-");
      mapPrefix("db-", "db-edge-");
      mapPrefix("tool-", "tool-edge-");
      mapPrefix("llm-", "llm-edge-");
      // Kafka serial publish->recv cases
      if (aid.startsWith("kafka-")) {
        const pubSpanId = aid.slice("kafka-".length);
        const recvId = tree.kafkaPublishToRecv?.get(pubSpanId);
        if (recvId) out.add(`kafka-serial-${pubSpanId}->${recvId}`);
      } else if (tree.internals.has(aid) && (tree.internals.get(aid)!.kind === "RECV")) {
        // If current is a RECV linked to publish
        for (const [pubSpanId, recvId] of (tree.kafkaPublishToRecv || new Map())) {
          if (recvId === aid) { out.add(`kafka-serial-${pubSpanId}->${recvId}`); break; }
        }
      }
      return out;
    };
    

    // Build internal-only children adjacency and parent map
    const internalChildren = new Map<string, string[]>();
    const internalParent = new Map<string, string>();
    for (const [id, op] of tree.internals.entries()) {
      let p = op.parent;
      // Remap tool nodes to be parallel under triage root when available
      if (isTool(op) && triageRootId) {
        p = triageRootId;
      }
      if (p && tree.internals.has(p)) {
        internalParent.set(id, p);
        const arr = internalChildren.get(p) || [];
        arr.push(id);
        internalChildren.set(p, arr);
      }
    }

    // Precompute set of RECV ids linked to a Kafka publish (early, for timeline)
    const recvLinkedEarly = new Set<string>();
    if (tree.kafkaPublishToRecv) {
      for (const [, recvId] of tree.kafkaPublishToRecv.entries()) recvLinkedEarly.add(recvId);
    }

    // Build edge timeline from tree (timestamps per type)
    type EdgeInfo = { id: string; ts: number; kindOrder: number };
    const edgeInfos: EdgeInfo[] = [];
    const kindOrderOf = (k: string) => (
      k === "ACTION" ? 0 : k === "HTTP" ? 1 : k === "DB" ? 2 : k === "KAFKA" ? 3 : k === "TOOL" ? 4 : k === "LLM" ? 5 : 9
    );
    // Per-type insertion order fallbacks to ensure monotonic ordering even if ts/tsFirst are missing
    const internalOrder = new Map<string, number>(); { let i = 0; for (const [id] of tree.internals.entries()) internalOrder.set(id, i++); }
    const httpOrder = new Map<string, number>(); { let i = 0; for (const [id] of tree.http.entries()) httpOrder.set(id, i++); }
    const kafkaOrder = new Map<string, number>(); { let i = 0; for (const [id] of tree.kafka.entries()) kafkaOrder.set(id, i++); }
    const dbOrder = new Map<string, number>(); { let i = 0; for (const [id] of tree.db.entries()) dbOrder.set(id, i++); }
    const toolOrder = new Map<string, number>(); { let i = 0; for (const [id] of tree.tool.entries()) toolOrder.set(id, i++); }
    const llmOrder = new Map<string, number>(); { let i = 0; for (const [id] of tree.llm.entries()) llmOrder.set(id, i++); }

    const tsOfInternal = (id: string) => tree.internals.get(id)?.ts ?? internalOrder.get(id) ?? 0;
    const tsOfHttp = (id: string) => tree.http.get(id)?.tsFirst ?? httpOrder.get(id) ?? 0;
    const tsOfKafka = (id: string) => tree.kafka.get(id)?.tsFirst ?? kafkaOrder.get(id) ?? 0;
    const tsOfDb = (id: string) => tree.db.get(id)?.tsFirst ?? dbOrder.get(id) ?? 0;
    const tsOfTool = (id: string) => tree.tool.get(id)?.tsFirst ?? toolOrder.get(id) ?? 0;
    const tsOfLlm = (id: string) => tree.llm.get(id)?.tsFirst ?? llmOrder.get(id) ?? 0;

    // Internals parent->child, skipping parent->RECV if RECV is linked to publish (we don't draw that edge)
    for (const [id, op] of tree.internals.entries()) {
      const p = op.parent;
      if (!p || !tree.internals.has(p)) continue;
      if (op.kind === "RECV" && recvLinkedEarly.has(id)) continue;
      edgeInfos.push({ id: `${p}->${id}`, ts: tsOfInternal(id), kindOrder: kindOrderOf("ACTION") });
    }
    // HTTP
    for (const [id] of tree.http.entries()) edgeInfos.push({ id: `http-edge-${id}`, ts: tsOfHttp(id), kindOrder: kindOrderOf("HTTP") });
    // DB
    for (const [id] of tree.db.entries()) edgeInfos.push({ id: `db-edge-${id}`, ts: tsOfDb(id), kindOrder: kindOrderOf("DB") });
    // Kafka external
    for (const [id] of tree.kafka.entries()) edgeInfos.push({ id: `kafka-edge-${id}`, ts: tsOfKafka(id), kindOrder: kindOrderOf("KAFKA") });
    // Kafka serial publish->RECV
    if (tree.kafkaPublishToRecv) {
      for (const [pubSpanId, recvId] of tree.kafkaPublishToRecv.entries()) {
        edgeInfos.push({ id: `kafka-serial-${pubSpanId}->${recvId}`, ts: tsOfKafka(pubSpanId) || tsOfInternal(recvId), kindOrder: kindOrderOf("KAFKA") });
      }
    }
    // Tool
    for (const [id] of tree.tool.entries()) edgeInfos.push({ id: `tool-edge-${id}`, ts: tsOfTool(id), kindOrder: kindOrderOf("TOOL") });
    // LLM
    for (const [id] of tree.llm.entries()) edgeInfos.push({ id: `llm-edge-${id}`, ts: tsOfLlm(id), kindOrder: kindOrderOf("LLM") });

    edgeInfos.sort((a, b) => (a.ts - b.ts) || (a.kindOrder - b.kindOrder) || a.id.localeCompare(b.id));
    const edgeTimeline = edgeInfos.map(e => e.id);

    // Select edge by current rendered event timestamp (latest edge with ts <= current event ts)
    const currentEventTs = (() => {
      if (filtered.length === 0) return -Infinity;
      const idx = Math.max(0, Math.min(step - 1, filtered.length - 1));
      const ev = filtered[idx];
      return Number(ev?.startTime ?? ev?._ts ?? 0);
    })();
    const eligible = edgeInfos.filter(e => e.ts <= currentEventTs);
    const selectedEdgeIds: Set<string> = new Set<string>();
    if (eligible.length > 0) {
      selectedEdgeIds.add(eligible[eligible.length - 1].id);
    } else {
      // no eligible edges for current event ts
    }

    // Seed default columns from depth
    for (const [id, op] of tree.internals.entries()) {
      // Place tools one column to the right of their effective internal parent (remapped or original)
      if (isTool(op)) {
        const p = internalParent.get(id) ?? op.parent;
        const pCol = p ? (finalColumn.get(p) ?? (depth.get(p) || 0)) : (triageRootId ? (finalColumn.get(triageRootId) ?? (depth.get(triageRootId) || 0)) : (depth.get(id) || 0));
        finalColumn.set(id, pCol + 1);
      } else {
        finalColumn.set(id, (depth.get(id) || 0));
      }
    }

    // Determine RECV columns from Kafka publishes and propagate to descendants with +1 per internal edge
    const recvSeedColumn = new Map<string, number>();
    if (tree.kafkaPublishToRecv) {
      for (const [pubSpanId, recvId] of tree.kafkaPublishToRecv.entries()) {
        const recvOp = tree.internals.get(recvId);
        if (!recvOp) continue;
        const pub = tree.kafka.get(pubSpanId);
        if (!pub) continue;
        const parentCol = finalColumn.get(pub.parent) ?? (depth.get(pub.parent) || 0);
        const recvCol = parentCol + 2; // publish at parentCol+1, RECV at publish+1
        recvSeedColumn.set(recvId, recvCol);
      }
    }

    // Fixpoint propagate: enforce recv columns relative to current parent columns, then push to descendants, repeat until stable
    const propagateFrom = (startId: string, startCol: number) => {
      const q: Array<{ id: string; col: number }> = [{ id: startId, col: startCol }];
      while (q.length) {
        const { id, col } = q.shift()!;
        const kids = internalChildren.get(id) || [];
        for (const k of kids) {
          const kop = tree.internals.get(k);
          // Do not push Kafka-derived columns into tools (keep tools near triage)
          if (kop && isTool(kop)) continue;
          const desired = col + 1;
          if ((finalColumn.get(k) || 0) < desired) {
            finalColumn.set(k, desired);
            q.push({ id: k, col: desired });
          }
        }
      }
    };

    let changed = true; let iterations = 0;
    while (changed && iterations < 10) {
      changed = false; iterations++;
      if (tree.kafkaPublishToRecv) {
        for (const [pubSpanId, recvId] of tree.kafkaPublishToRecv.entries()) {
          const pub = tree.kafka.get(pubSpanId); if (!pub) continue;
          const parentCol = finalColumn.get(pub.parent) ?? (depth.get(pub.parent) || 0);
          const desiredRecv = parentCol + 2;
          if ((finalColumn.get(recvId) || 0) < desiredRecv) {
            finalColumn.set(recvId, desiredRecv);
            propagateFrom(recvId, desiredRecv);
            changed = true;
          }
        }
      }
      // General parent->child constraint: child column >= parent column + 1
      for (const [child, parent] of internalParent.entries()) {
        const pCol = finalColumn.get(parent) ?? (depth.get(parent) || 0);
        const desired = pCol + 1;
        if ((finalColumn.get(child) || 0) < desired) {
          finalColumn.set(child, desired);
          propagateFrom(child, desired);
          changed = true;
        }
      }
    }

    // Build lane-based ordering per column to reduce spaghetti
    const columnNodes = new Map<number, string[]>();
    let minCol = Number.MAX_SAFE_INTEGER, maxCol = -1;
    for (const [id] of tree.internals.entries()) {
      const c = finalColumn.get(id) ?? (depth.get(id) || 0);
      const arr = columnNodes.get(c) || [];
      arr.push(id);
      columnNodes.set(c, arr);
      if (c < minCol) minCol = c; if (c > maxCol) maxCol = c;
    }

    const getPrevColumnAncestor = (id: string, targetCol: number): string | null => {
      let cur = id;
      while (true) {
        const p = internalParent.get(cur);
        if (!p) return null;
        const pCol = finalColumn.get(p) ?? (depth.get(p) || 0);
        if (pCol === targetCol) return p;
        cur = p;
      }
    };

    const columnOrder = new Map<number, string[]>();
    const rowIndex = new Map<string, number>();
    // Track actual rendered internal columns
    const renderedInternalCol = new Map<string, number>();
    // Seed column 0 (or minCol) using existing siblingIndex for stability
    if (minCol <= maxCol) {
      const base = (columnNodes.get(minCol) || []).slice();
      base.sort((a, b) => (siblingIndex.get(a) || 0) - (siblingIndex.get(b) || 0) || a.localeCompare(b));
      columnOrder.set(minCol, base);
      base.forEach((id, i) => rowIndex.set(id, i));
    }
    // Process columns left->right
    for (let c = minCol + 1; c <= maxCol; c++) {
      const ids = columnNodes.get(c) || [];
      if (ids.length === 0) continue;
      // Group by laneKey = nearest ancestor at previous column
      const prevOrder = columnOrder.get(c - 1) || [];
      const prevPos = new Map<string, number>(); prevOrder.forEach((id, i) => prevPos.set(id, i));
      const laneGroups = new Map<string, string[]>();
      const laneKeys: string[] = [];
      for (const id of ids) {
        const key = getPrevColumnAncestor(id, c - 1) || `__root__:${id}`;
        if (!laneGroups.has(key)) { laneGroups.set(key, []); laneKeys.push(key); }
        laneGroups.get(key)!.push(id);
      }
      // Order lanes by position of their key in previous column (fallback lexical)
      laneKeys.sort((a, b) => {
        const pa = prevPos.has(a) ? prevPos.get(a)! : Number.MAX_SAFE_INTEGER;
        const pb = prevPos.has(b) ? prevPos.get(b)! : Number.MAX_SAFE_INTEGER;
        if (pa !== pb) return pa - pb; return a.localeCompare(b);
      });
      // Order inside lane by service then id (stable)
      const ordered: string[] = [];
      for (const key of laneKeys) {
        const arr = laneGroups.get(key)!;
        arr.sort((a, b) => {
          const sa = tree.internals.get(a)?.service || "";
          const sb = tree.internals.get(b)?.service || "";
          if (sa !== sb) return sa.localeCompare(sb);
          return a.localeCompare(b);
        });
        ordered.push(...arr);
      }
      columnOrder.set(c, ordered);
      // Assign row indices with lane gaps between lane groups
      let baseRow = 0;
      for (const key of laneKeys) {
        const arr = laneGroups.get(key)!;
        for (let i = 0; i < arr.length; i++) {
          rowIndex.set(arr[i], baseRow + i);
        }
        baseRow += arr.length + 1; // lane gap of 1 row
      }
    }

    // External children renderer helper (hoisted for use in internal positioning)
    const placeChild = (parentId: string, childId: string, kind: "http" | "kafka" | "db" | "tool" | "llm") => {
      // Prefer the actual rendered column of the parent (after all clamps), fallback to finalColumn, then depth
      const parentCol = renderedInternalCol.has(parentId)
        ? renderedInternalCol.get(parentId)!
        : (finalColumn.has(parentId) ? finalColumn.get(parentId)! : (depth.get(parentId) || 0));
      const parentRow = rowIndex.get(parentId) || 0;
      const x = 120 + (parentCol + 1) * colWidth;
      const layerOffset = (parentCol + 1) > 0 ? Math.floor(rowHeight / 2) : 0;
      // Align externals exactly to the parent's row to enable straight edges
      const y = 80 + parentRow * rowHeight + layerOffset;
      return { x, y };
    };

    // Precompute RECVs linked to a Kafka publish for serial rendering
    const recvLinkedToPublish = new Set<string>();
    const recvToPub = new Map<string, string>(); // recv internal id -> kafka publish span id
    if (tree.kafkaPublishToRecv) {
      for (const [pubSpanId, recvId] of tree.kafkaPublishToRecv.entries()) {
        recvLinkedToPublish.add(recvId);
        recvToPub.set(recvId, pubSpanId);
      }
    }

    // Track computed column index for special RECVs to enforce right-shift for their descendants
    // Column index is the logical column number used to derive x: x = 120 + column * colWidth
    const recvColumnIndex = new Map<string, number>();

    // Internal nodes
    for (const [id, op] of tree.internals.entries()) {
      const L = depth.get(id) || 0;
      const idx = rowIndex.get(id) ?? (siblingIndex.get(id) || 0);
      // Choose column: for tools, set to effectiveParentCol+1; for others, use max(depth, enforced)
      const enforcedCol = finalColumn.get(id) ?? L;
      let col = Math.max(L, enforcedCol);
      if (isTool(op)) {
        const p = internalParent.get(id) ?? op.parent;
        const pCol = p ? (finalColumn.get(p) ?? (depth.get(p) || 0)) : (triageRootId ? (finalColumn.get(triageRootId) ?? (depth.get(triageRootId) || 0)) : L);
        col = Math.max(enforcedCol, pCol + 1);
      }
      let x = 120 + col * colWidth;
      const layerOffset = L > 0 ? Math.floor(rowHeight / 2) : 0;
      let y = 80 + idx * rowHeight + layerOffset;
      // If this is a RECV linked to a Kafka publish, align Y to the publish node and use the enforced finalColumn for X
      if (op.kind === "RECV" && recvLinkedToPublish.has(id)) {
        const pubSpanId = recvToPub.get(id)!;
        const k = tree.kafka.get(pubSpanId);
        if (k && tree.internals.has(k.parent)) {
          const pubPos = placeChild(k.parent, pubSpanId, "kafka");
          y = pubPos.y; // align vertically
          const enforced = finalColumn.get(id) ?? col; // should already be enforced by fixpoint
          x = 120 + (enforced) * colWidth;
          recvColumnIndex.set(id, enforced);
        }
      }
      // Record the actual rendered column for downstream external child placement
      const renderedCol = Math.round((x - 120) / colWidth);
      renderedInternalCol.set(id, renderedCol);
      // No additional clamp needed; finalColumn already enforced via BFS
      const palette = serviceColors(op.service);
      const status = op.kind === "COMPLETE" ? "success" : op.kind === "WARN" ? "error" : "initial";
      nodes.push({ id, position: { x, y }, data: { label: op.service, description: op.label, kind: op.kind, status, palette }, type: "serviceInternal" });
      // Edge rendering for internals
      const effectiveParent = internalParent.get(id);
      if (effectiveParent && tree.internals.has(effectiveParent)) {
        // Skip parent->RECV edge if this RECV is linked behind a Kafka publish (we will draw publish->RECV instead)
        const isRecvLinked = op.kind === "RECV" && recvLinkedToPublish.has(id);
        // Skip serial tool->tool: since tools were remapped to triage root, we won't have tool->tool edges
        if (!isRecvLinked) {
          const eid = `${effectiveParent}->${id}`;
          const animated = selectedEdgeIds.has(eid);
          // Decide if this edge can be straight: same row and consecutive columns
          const pCol = renderedInternalCol.get(effectiveParent) ?? (finalColumn.get(effectiveParent) ?? (depth.get(effectiveParent) || 0));
          const cCol = renderedInternalCol.get(id) ?? (finalColumn.get(id) ?? (depth.get(id) || 0));
          const pRow = rowIndex.get(effectiveParent) ?? 0;
          const cRow = rowIndex.get(id) ?? 0;
          const straight = (cCol === pCol + 1) && (cRow === pRow);
          if (animated) { glowIds.add(effectiveParent); glowIds.add(id); }
          edges.push({ id: eid, source: effectiveParent, target: id, animated, type: "animatedSvgEdge", data: { kind: op.kind, shape: "circle", duration: 2, direction: "forward", curve: straight ? 0 : 0.3 }, markerEnd: { type: MarkerType.ArrowClosed }, sourceHandle: "r", targetHandle: "l" } as any);
        }
      }
    }

    // External children renderer helper (already defined above)

    // HTTP
    for (const [id, h] of tree.http.entries()) {
      if (!tree.internals.has(h.parent)) continue;
      const pos = placeChild(h.parent, id, "http");
      const palette = serviceColors(h.targetService);
      const nodeId = `http-${id}`;
      const status = "initial";
      nodes.push({ id: nodeId, position: pos, data: { label: h.targetService, method: h.method, endpoint: h.endpoint, status, palette }, type: "httpNode" });
      {
        const eid = `http-edge-${id}`;
        const animated = selectedEdgeIds.has(eid);
        // Straight if aligned: external is placed at parentRow and parentCol+1
        const pCol = renderedInternalCol.get(h.parent) ?? (finalColumn.get(h.parent) ?? (depth.get(h.parent) || 0));
        const pRow = rowIndex.get(h.parent) ?? 0;
        const cCol = pCol + 1; const cRow = pRow;
        const straight = (cCol === pCol + 1) && (cRow === pRow);
        if (animated) { glowIds.add(h.parent); glowIds.add(nodeId); }
        edges.push({ id: eid, source: h.parent, target: nodeId, animated, type: "animatedSvgEdge", data: { kind: "HTTP", shape: "circle", duration: 2, direction: "forward", curve: straight ? 0 : 0.3 }, markerEnd: { type: MarkerType.ArrowClosed }, sourceHandle: "r", targetHandle: "l" } as any);
      }
    }

    // Kafka
    for (const [id, k] of tree.kafka.entries()) {
      if (!tree.internals.has(k.parent)) continue;
      const pos = placeChild(k.parent, id, "kafka");
      const palette = serviceColors(k.service);
      const nodeId = `kafka-${id}`;
      const status = "initial";
      nodes.push({ id: nodeId, position: pos, data: { label: k.service, op: k.operation.toUpperCase(), topic: k.topic, status, palette }, type: "kafkaNode" });
      {
        const eid = `kafka-edge-${id}`;
        const animated = selectedEdgeIds.has(eid);
        const pCol = renderedInternalCol.get(k.parent) ?? (finalColumn.get(k.parent) ?? (depth.get(k.parent) || 0));
        const pRow = rowIndex.get(k.parent) ?? 0;
        const cCol = pCol + 1; const cRow = pRow;
        const straight = (cCol === pCol + 1) && (cRow === pRow);
        if (animated) { glowIds.add(k.parent); glowIds.add(nodeId); }
        edges.push({ id: eid, source: k.parent, target: nodeId, animated, type: "animatedSvgEdge", data: { kind: "KAFKA", shape: "circle", duration: 2, direction: "forward", curve: straight ? 0 : 0.3 }, markerEnd: { type: MarkerType.ArrowClosed }, sourceHandle: "r", targetHandle: "l" } as any);
      }
    }

    // Kafka publish -> RECV serial edges
    if (tree.kafkaPublishToRecv) {
      for (const [pubSpanId, recvId] of tree.kafkaPublishToRecv.entries()) {
        const sourceId = `kafka-${pubSpanId}`;
        if (!nodes.find(n => n.id === sourceId) || !nodes.find(n => n.id === recvId)) continue;
        const eid = `kafka-serial-${pubSpanId}->${recvId}`;
        const animated = selectedEdgeIds.has(eid);
        if (animated) { glowIds.add(sourceId); glowIds.add(recvId); }
        edges.push({ id: eid, source: sourceId, target: recvId, animated, type: "animatedSvgEdge", data: { kind: "KAFKA", shape: "circle", duration: 2, direction: "forward" }, markerEnd: { type: MarkerType.ArrowClosed }, sourceHandle: "r", targetHandle: "l" } as any);
      }
    }

    // DB
    for (const [id, d] of tree.db.entries()) {
      if (!tree.internals.has(d.parent)) continue;
      const pos = placeChild(d.parent, id, "db");
      const palette = serviceColors(d.service);
      const nodeId = `db-${id}`;
      const status = "initial";
      nodes.push({ id: nodeId, position: pos, data: { label: d.service, op: d.operation.toUpperCase(), collection: d.collection, status, palette }, type: "dbNode" });
      {
        const eid = `db-edge-${id}`;
        const animated = selectedEdgeIds.has(eid);
        const pCol = renderedInternalCol.get(d.parent) ?? (finalColumn.get(d.parent) ?? (depth.get(d.parent) || 0));
        const pRow = rowIndex.get(d.parent) ?? 0;
        const cCol = pCol + 1; const cRow = pRow;
        const straight = (cCol === pCol + 1) && (cRow === pRow);
        if (animated) { glowIds.add(d.parent); glowIds.add(nodeId); }
        edges.push({ id: eid, source: d.parent, target: nodeId, animated, type: "animatedSvgEdge", data: { kind: "DB", shape: "circle", duration: 2, direction: "forward", curve: straight ? 0 : 0.3 }, markerEnd: { type: MarkerType.ArrowClosed }, sourceHandle: "r", targetHandle: "l" } as any);
      }
    }

    // Tool
    for (const [id, t] of tree.tool.entries()) {
      if (!tree.internals.has(t.parent)) continue;
      const pos = placeChild(t.parent, id, "tool");
      const palette = serviceColors(t.service);
      const nodeId = `tool-${id}`;
      const status = "initial";
      nodes.push({ id: nodeId, position: pos, data: { label: t.service, toolName: t.toolName, status, palette }, type: "toolNode" });
      {
        const eid = `tool-edge-${id}`;
        const animated = selectedEdgeIds.has(eid);
        const pCol = renderedInternalCol.get(t.parent) ?? (finalColumn.get(t.parent) ?? (depth.get(t.parent) || 0));
        const pRow = rowIndex.get(t.parent) ?? 0;
        const cCol = pCol + 1; const cRow = pRow;
        const straight = (cCol === pCol + 1) && (cRow === pRow);
        if (animated) { glowIds.add(t.parent); glowIds.add(nodeId); }
        edges.push({ id: eid, source: t.parent, target: nodeId, animated, type: "animatedSvgEdge", data: { kind: "TOOL", shape: "circle", duration: 2, direction: "forward", curve: straight ? 0 : 0.3 }, markerEnd: { type: MarkerType.ArrowClosed }, sourceHandle: "r", targetHandle: "l" } as any);
      }
    }

    // LLM
    for (const [id, l] of tree.llm.entries()) {
      if (!tree.internals.has(l.parent)) continue;
      const pos = placeChild(l.parent, id, "llm");
      const palette = serviceColors(l.service);
      const nodeId = `llm-${id}`;
      const status = "initial";
      nodes.push({ id: nodeId, position: pos, data: { label: l.service, model: l.model, status, palette }, type: "llmNode" });
      {
        const eid = `llm-edge-${id}`;
        const animated = selectedEdgeIds.has(eid);
        const pCol = renderedInternalCol.get(l.parent) ?? (finalColumn.get(l.parent) ?? (depth.get(l.parent) || 0));
        const pRow = rowIndex.get(l.parent) ?? 0;
        const cCol = pCol + 1; const cRow = pRow;
        const straight = (cCol === pCol + 1) && (cRow === pRow);
        if (animated) { glowIds.add(l.parent); glowIds.add(nodeId); }
        edges.push({ id: eid, source: l.parent, target: nodeId, animated, type: "animatedSvgEdge", data: { kind: "LLM", shape: "circle", duration: 2, direction: "forward", curve: straight ? 0 : 0.3 }, markerEnd: { type: MarkerType.ArrowClosed }, sourceHandle: "r", targetHandle: "l" } as any);
      }
    }

    // Simple per-column collision resolver
    const EST_HEIGHT = 160; const GAP = 28;
    const byDepth = new Map<number, Node[]>();
    for (const n of nodes) {
      const L = Math.max(0, Math.round(((n.position.x - 120) / colWidth)));
      const arr = byDepth.get(L) || [];
      arr.push(n);
      byDepth.set(L, arr);
    }
    for (const [L, list] of byDepth.entries()) {
      list.sort((a,b) => a.position.y - b.position.y);
      let cursor = -Infinity;
      for (const n of list) {
        if (n.position.y < cursor) n.position.y = cursor;
        cursor = n.position.y + EST_HEIGHT + GAP;
      }
    }

    // Apply green glow to endpoints of the animated edge
    for (const n of nodes) {
      if (glowIds.has(n.id)) {
        (n.data as any).status = "loading";
      }
    }

    
    return { nodes, edges };
  }, [filtered, step, playing]);

  // Fit to view on change
  useEffect(() => {
    if (nodes.length > 0 && rfRef.current) {
      const id = setTimeout(() => { try { rfRef.current?.fitView({ padding: 0.2, includeHiddenNodes: true }); } catch {} }, 0);
      return () => clearTimeout(id);
    }
  }, [nodes.length]);

  // Table rows
  type Row = { key: string; time: string; traceId: string; service: string; name: string; spanId: string; parentSpanId: string; status: string };
  const rows = useMemo<Row[]>(() => filtered.map((e, i) => ({
    key: `${e._ts}-${i}`,
    time: e.startTime ? dayjs(e.startTime).format("HH:mm:ss SSS") : dayjs(e._ts).format("HH:mm:ss SSS"),
    traceId: e.correlationId || "",
    service: e.service || "-",
    name: e.opLabel || "",
    spanId: e.spanId || "",
    parentSpanId: e.parentSpanId || "",
    status: e.status || "",
  })), [filtered]);

  const columns: TableProps<Row>["columns"] = [
    { title: "Time", dataIndex: "time", key: "time", width: 140 },
    { title: "TraceId", dataIndex: "traceId", key: "traceId", width: 320 },
    { title: "Service", dataIndex: "service", key: "service", width: 200 },
    { title: "Name", dataIndex: "name", key: "name", width: 260 },
    { title: "Span", dataIndex: "spanId", key: "spanId", width: 240 },
    { title: "Parent", dataIndex: "parentSpanId", key: "parentSpanId", width: 240 },
    { title: "Status", dataIndex: "status", key: "status", width: 120 },
  ];

  const traceIds = useMemo<string[]>(() => Array.from(new Set(events.map((e: OtelUiEvent) => e.correlationId).filter(Boolean) as string[])), [events]);

  // console.log({events, nodes, edges})
  return (
    <Card variant="outlined">
      <Title level={3}>Trace v2 (OTEL)</Title>
      <Space style={{ marginBottom: 8 }} wrap>
        <Text type="secondary">WebSocket:</Text>
        <Tag color={connected ? "green" : "red"}>{connected ? "Connected" : "Disconnected"}</Tag>
        {error ? <Alert type="error" showIcon message={error} /> : null}
        {traceIds.length ? <Text type="secondary">TraceIds: {traceIds.length}</Text> : null}
        <Select
          showSearch allowClear
          placeholder={traceIds.length ? "Filter by traceId" : "No traceIds yet"}
          style={{ minWidth: 360 }}
          value={filterTraceId}
          onChange={(v) => setFilterTraceId(v)}
          options={traceIds.map((id) => ({ label: id, value: id }))}
          filterOption={(input, option) => (option?.label as string)?.toLowerCase().includes(input.toLowerCase())}
        />
        <Button onClick={() => { clear(); setFilterTraceId(undefined); }}>Clear</Button>
        <Divider type="vertical" />
        <Space>
          <Button onClick={() => { setStep(0); setPlaying(false); }}>Reset</Button>
          {playing ? (
            <Button type="primary" onClick={() => setPlaying(false)}>Pause</Button>
          ) : (
            <Button type="primary" disabled={filtered.length === 0} onClick={() => setPlaying(true)}>Play</Button>
          )}
          <Button onClick={() => setStep((s) => Math.max(s - 1, 0))} disabled={step === 0}>Back</Button>
          <Button onClick={() => setStep((s) => Math.min(s + 1, filtered.length))} disabled={filtered.length === 0}>Step</Button>
          <Space style={{ minWidth: 220 }}>
            <Text type="secondary">Speed (ms):</Text>
            <Slider style={{ width: 160 }} min={100} max={2000} step={100} value={speed} onChange={(v) => setSpeed(Number(v))} />
          </Space>
          <Text type="secondary">Events: {step}/{filtered.length}</Text>
        </Space>
      </Space>

      <div style={{ height: 560, marginTop: 8, border: "1px solid #f0f0f0", borderRadius: 8 }}>
        {filtered.length === 0 ? (
          <Empty description="No OTEL events yet..." style={{ marginTop: 120 }} />
        ) : (
          <ReactFlow
            nodes={nodes}
            edges={edges}
            nodeTypes={nodeTypes as any}
            edgeTypes={{ animatedSvgEdge: AnimatedSvgEdge } as any}
            fitView
            fitViewOptions={{ padding: 0.2 }}
            minZoom={0.1}
            onInit={(inst) => { rfRef.current = inst; try { inst.fitView({ padding: 0.2 }); } catch {} }}
          >
            <MiniMap zoomable pannable />
            <Controls />
            <Background variant={BackgroundVariant.Dots} gap={12} size={1} />
          </ReactFlow>
        )}
      </div>

      <Card style={{ marginTop: 16 }} title="Raw OTEL Events">
        {filtered.length === 0 ? (
          <Empty description="No events" />
        ) : (
          <Table size="small" columns={columns as any} dataSource={rows} pagination={false} scroll={{ y: 260 }} />
        )}
      </Card>
    </Card>
  );
}
