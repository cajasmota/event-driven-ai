"use client";

import { Handle, Position } from "@xyflow/react";
import { BaseNode, BaseNodeHeader, BaseNodeHeaderTitle, BaseNodeContent } from "@/components/base-node";
import { NodeStatusIndicator } from "@/components/node-status-indicator";
import { Cpu, Globe, Database as DbIcon, MessageSquare, Wrench, Sparkles } from "lucide-react";

export type Palette = { primary: string; primaryText: string; border: string; softBg: string; icon: string; tagBg: string; tagText: string };

type Common = { label: string; description?: string; status?: "loading" | "success" | "error" | "initial"; palette: Palette; tag?: string; sub?: string };

function Shell({ icon, data }: { icon: any; data: Common }) {
  const isActive = data.status === "loading";
  const glow: React.CSSProperties = isActive ? { boxShadow: "0 0 0 3px rgba(34,197,94,0.35), 0 0 24px rgba(34,197,94,0.30)" } : {};
  const indicator: "loading" | "success" | "error" | "initial" = isActive ? "initial" : (data.status || "initial");
  const sc = data.palette;
  return (
    <div style={{ minWidth: 340, border: `1px solid ${sc.border}`, borderRadius: 10, ...glow }}>
      <BaseNode>
        <div className="px-3 py-2">
          <BaseNodeHeader style={{ padding: 10, borderBottom: `1px solid ${sc.border}`, background: sc.softBg }}>
            <div className="flex items-center gap-2">
              {icon}
              <BaseNodeHeaderTitle style={{ color: sc.primaryText }}>{data.label}</BaseNodeHeaderTitle>
              {data.tag ? <span style={{ marginLeft: 6, fontSize: 10, background: sc.tagBg, color: sc.tagText, padding: "2px 6px", borderRadius: 6 }}>{data.tag}</span> : null}
            </div>
            <NodeStatusIndicator status={indicator}><span /></NodeStatusIndicator>
          </BaseNodeHeader>
          <BaseNodeContent style={{ padding: 10 }}>
            {data.sub ? <div className="text-xs text-muted-foreground">{data.sub}</div> : null}
            {data.description ? (
              <div className="text-xs text-muted-foreground" style={{ maxWidth: 340, whiteSpace: "pre-wrap", wordBreak: "break-word" }}>{data.description}</div>
            ) : null}
          </BaseNodeContent>
        </div>
      </BaseNode>
      <Handle id="l" type="target" position={Position.Left} />
      <Handle id="r" type="source" position={Position.Right} />
    </div>
  );
}

export function ServiceInternalNode({ data }: { data: Common & { kind: string } }) {
  const Icon = <Cpu className="size-4" style={{ color: data.palette.icon }} />;
  const tag = data.tag || data.kind;
  return <Shell icon={Icon} data={{ ...data, tag }} />;
}

export function HttpNode({ data }: { data: Common & { method?: string; endpoint?: string } }) {
  const Icon = <Globe className="size-4" style={{ color: data.palette.icon }} />;
  const sub = `${data.method ?? ""} ${data.endpoint ?? ""}`.trim();
  return <Shell icon={Icon} data={{ ...data, sub }} />;
}

export function KafkaNode({ data }: { data: Common & { op: string; topic: string } }) {
  const Icon = <MessageSquare className="size-4" style={{ color: data.palette.icon }} />;
  const tag = data.tag || data.op;
  const sub = `topic: ${data.topic}`;
  return <Shell icon={Icon} data={{ ...data, tag, sub }} />;
}

export function DbNode({ data }: { data: Common & { op: string; collection?: string } }) {
  const Icon = <DbIcon className="size-4" style={{ color: data.palette.icon }} />;
  const sub = data.collection ? `collection: ${data.collection}` : undefined;
  const tag = data.tag || data.op;
  return <Shell icon={Icon} data={{ ...data, tag, sub }} />;
}

export function ToolNode({ data }: { data: Common & { toolName: string } }) {
  const Icon = <Wrench className="size-4" style={{ color: data.palette.icon }} />;
  const tag = data.tag || "TOOL";
  const sub = data.toolName;
  return <Shell icon={Icon} data={{ ...data, tag, sub }} />;
}

export function LlmNode({ data }: { data: Common & { model: string; finish?: string } }) {
  const Icon = <Sparkles className="size-4" style={{ color: data.palette.icon }} />;
  const sub = data.model;
  const tag = data.tag || "LLM";
  return <Shell icon={Icon} data={{ ...data, tag, sub }} />;
}

export const nodeTypes = {
  serviceInternal: ServiceInternalNode,
  httpNode: HttpNode,
  kafkaNode: KafkaNode,
  dbNode: DbNode,
  toolNode: ToolNode,
  llmNode: LlmNode,
};
