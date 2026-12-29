"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { APPLY_LABEL, BUILD_PLAN_LABEL, CANCEL_LABEL, REBUILD_LABEL, SHORTCUTS_LABEL, SHORTCUT_ALL_IN_ONE, SHORTCUT_ONE_PER_TASK, SHORTCUT_SAME_MODEL, rebuildText } from "../planCopy";
import type { PlanEditHandlers } from "../planEditHandlers";
import type { AgentChoice, AgentOption } from "../terminalContract";
import { AgentChoiceField } from "./AgentChoiceField";

type Rebuild = "allInOne" | "onePerTask";
type Stage = "idle" | "choosing" | Rebuild;
type Props = { agents: AgentOption[]; initialChoice: AgentChoice; rebuilt: number; edits: PlanEditHandlers };
type ConfirmProps = { rebuilt: number; onConfirm: () => void; onCancel: () => void };
type ChoiceProps = { agents: AgentOption[]; initialChoice: AgentChoice; onApply: (choice: AgentChoice) => void };

function RebuildConfirm({ rebuilt, onConfirm, onCancel }: ConfirmProps) {
  return (
    <div role="alert" className="flex flex-wrap items-center gap-3 rounded-xl border border-line bg-surface p-4">
      <p className="min-w-56 flex-1 text-sm font-medium text-ink">{rebuildText(rebuilt)}</p>
      <div className="flex gap-2">
        <Button type="button" size="sm" variant="secondary" onClick={onCancel}>{CANCEL_LABEL}</Button>
        <Button type="button" size="sm" variant="danger" onClick={onConfirm}>{REBUILD_LABEL}</Button>
      </div>
    </div>
  );
}

function SameChoice({ agents, initialChoice, onApply }: ChoiceProps) {
  const [choice, setChoice] = useState<AgentChoice>(initialChoice);
  return (
    <div className="flex flex-wrap items-end gap-3 rounded-xl border border-line bg-surface p-4">
      <div className="min-w-0 flex-1"><AgentChoiceField compact agents={agents} value={choice} onChange={setChoice} /></div>
      <Button type="button" size="sm" onClick={() => onApply(choice)}>{APPLY_LABEL}</Button>
    </div>
  );
}

export function PlanShortcuts({ agents, initialChoice, rebuilt, edits }: Props) {
  const [stage, setStage] = useState<Stage>("idle");
  const run = (rebuild: Rebuild) => {
    edits[rebuild]();
    setStage("idle");
  };
  const ask = (rebuild: Rebuild) => (rebuilt === 0 ? run(rebuild) : setStage(rebuild));
  const apply = (choice: AgentChoice) => {
    edits.sameChoice(choice);
    setStage("idle");
  };
  return (
    <div role="group" aria-label={SHORTCUTS_LABEL} className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <span className="mr-1 text-xs text-ink-3">{BUILD_PLAN_LABEL}</span>
        <Button type="button" size="sm" variant="secondary" onClick={() => ask("allInOne")}>{SHORTCUT_ALL_IN_ONE}</Button>
        <Button type="button" size="sm" variant="secondary" onClick={() => ask("onePerTask")}>{SHORTCUT_ONE_PER_TASK}</Button>
        {rebuilt > 0 ? <Button type="button" size="sm" variant="secondary" aria-expanded={stage === "choosing"} onClick={() => setStage(stage === "choosing" ? "idle" : "choosing")}>{SHORTCUT_SAME_MODEL}</Button> : null}
      </div>
      {stage === "choosing" ? <SameChoice agents={agents} initialChoice={initialChoice} onApply={apply} /> : null}
      {stage === "allInOne" || stage === "onePerTask" ? <RebuildConfirm rebuilt={rebuilt} onConfirm={() => run(stage)} onCancel={() => setStage("idle")} /> : null}
    </div>
  );
}
