import type { Block, ExperienceContent, ExperienceReport, Unit } from "@flow-dev/api";

export type { Block, ExperienceContent, ExperienceReport, Unit };
export type TextBlockData = Extract<Block, { type: "text" }>;
export type TableBlockData = Extract<Block, { type: "table" }>;
export type FlowBlockData = Extract<Block, { type: "flow" }>;
export type SimulationBlockData = Extract<Block, { type: "simulation" }>;
export type ComparisonBlockData = Extract<Block, { type: "comparison" }>;
export type IllustrationBlockData = Extract<Block, { type: "illustration" }>;
export type FlowNodeData = FlowBlockData["nodes"][number];
export type FlowEdgeData = FlowBlockData["edges"][number];
export type ScenarioData = ComparisonBlockData["scenarios"][number];
export type Outcome = SimulationBlockData["fallback"];

export type IllustrationSlot = { key: string; imageUrl: string | null; altText: string | null; status: "ready" | "preparing" | "failed"; reasonText: string | null };
export type OpenSource = (unitId: string, evidenceIndex: number) => void;
export type EvidenceAccess = { unitsById: Map<string, Unit>; onOpenSource: OpenSource };
export type ExperienceBlocksProps = { content: ExperienceContent; report: ExperienceReport; illustrations: IllustrationSlot[]; onOpenSource: OpenSource; onRedoIllustration: (key: string) => void };
