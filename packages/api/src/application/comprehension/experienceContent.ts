export type FlowNode = { id: string; label: string; detail: string; inputs: string[]; outputs: string[]; unitIds: string[] };
export type FlowEdge = { from: string; to: string; label: string | null };
export type Condition = { id: string; label: string; options: { id: string; label: string }[] };
export type Outcome = { title: string; detail: string; unitIds: string[] };
export type SimulationRule = { id: string; when: { conditionId: string; optionId: string }[]; outcome: Outcome; unitIds: string[] };
export type CodeLine = { text: string; note: string | null };
export type Scenario = { title: string; verdict: "right" | "wrong" | "neutral"; body: string; code: { language: string; lines: CodeLine[] } | null; unitIds: string[] };
export type Unit = { id: string; role: string | null; statement: string; kind: "objective" | "rule" | "workflow" | "decision" | "relationship" | "example" | "criterion" | "reference"; force: "obligation" | "prohibition" | "recommendation" | "restriction" | null; conditions: string[]; exceptions: string[]; basis: "explicit" | "interpretation" | "inference" | "hypothetical" | "undefined"; evidence: { path: string; excerpt: string }[] };
export type Block = { id: string; depth: "overview" | "functional" | "technical"; title: string; unitIds: string[] } & (
  | { type: "text"; body: string }
  | { type: "table"; columns: string[]; rows: string[][] }
  | { type: "flow"; nodes: FlowNode[]; edges: FlowEdge[] }
  | { type: "simulation"; conditions: Condition[]; rules: SimulationRule[]; fallback: Outcome }
  | { type: "comparison"; scenarios: [Scenario, Scenario] }
  | { type: "illustration"; key: string; purpose: string; scene: string }
);
export type ExperienceContent = { version: 1; units: Unit[]; blocks: Block[] };
export const CONTRACT_VERSION = 2 as const;
