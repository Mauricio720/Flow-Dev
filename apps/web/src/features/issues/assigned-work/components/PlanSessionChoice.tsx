"use client";

import { useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { agentChoiceLabel } from "../agentChoiceCopy";
import { choiceNeedsAttention } from "../agentChoiceModel";
import { CHANGE_CHOICE_LABEL, changeChoiceLabel } from "../planCopy";
import type { AgentChoice, AgentOption } from "../terminalContract";
import { AgentChoiceField } from "./AgentChoiceField";

type Props = { position: number; agents: AgentOption[]; value: AgentChoice; editable: boolean; onChange: (choice: AgentChoice) => void };

export function PlanSessionChoice({ position, agents, value, editable, onChange }: Props) {
  const panelId = useId();
  const [open, setOpen] = useState(() => choiceNeedsAttention(agents, value));
  if (!editable) return <AgentChoiceField agents={agents} value={value} readOnly />;
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-x-2 text-sm text-ink">
        <span>{agentChoiceLabel(value)}</span>
        <Button type="button" size="sm" variant="ghost" aria-label={changeChoiceLabel(position)} aria-expanded={open} aria-controls={panelId} onClick={() => setOpen(!open)}>{CHANGE_CHOICE_LABEL}</Button>
      </div>
      <div id={panelId} hidden={!open}>{open ? <AgentChoiceField compact agents={agents} value={value} onChange={onChange} /> : null}</div>
    </div>
  );
}
