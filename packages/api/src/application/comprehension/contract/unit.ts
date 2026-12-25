import type { Unit } from "../experienceContent";

export type UnitV2 = Omit<Unit, "kind"> & {
  kind: Unit["kind"] | "requirement" | "task" | "finding" | "result";
  severity: string | null;
  state: "planned" | "done" | "passed" | "failed" | "not_run" | "unknown" | null;
};

export type Sense = "structure" | "decision" | "behavior" | "attention" | "constraint" | "source";
export type Claim = { text: string; unitIds: string[] };
export type Aspect = { id: string; label: string; explanation: string; unitIds: string[]; marks: { pane: number; lines: number[] }[] };
export type Pane = {
  title: string;
  verdict: "right" | "wrong" | "neutral";
  body: string | null;
  unitIds: string[];
  code: { language: string; lines: { text: string; change: "added" | "removed" | null; note: string | null }[] } | null;
};
export type ModuleBase = { id: string; questionId: string | null; title: string; unitIds: string[]; emphasis: "lead" | "standard" | "compact"; depth: "essential" | "detail" };
