"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { AGENT_FIELD_LABEL, agentLabel } from "../agentChoiceCopy";
import { CONFIRM_SWITCH_LABEL, DECLINE_SWITCH_LABEL, ROUTE_SWITCH_CARD_LABEL, ROUTE_SWITCH_REASONS_LABEL, routeTrail, switchStateNote } from "../routeSwitchCopy";
import type { RouteSwitchChoice, RouteSwitchDecision, RouteSwitchView } from "../sessionContract";
import { SAME_REVIEWER } from "../launchPurposeModel";
import type { AgentChoice, AgentOption, ReviewerChoice } from "../terminalContract";
import { ModelAndEffort } from "./AgentChoiceField";
import { ReviewerChoiceField } from "./ReviewerChoiceField";

type Props = { proposal: RouteSwitchView; canDecide: boolean; pending: boolean; error: string | null; agents?: AgentOption[] | null; sessionChoice?: AgentChoice | null; onDecide: (decision: RouteSwitchDecision, choice?: RouteSwitchChoice, reviewer?: ReviewerChoice) => void };
type ChoiceProps = { agents: AgentOption[]; value: AgentChoice; pending: boolean; onChange: (choice: AgentChoice) => void };

const FRAME = "space-y-3 rounded-xl border-2 border-clarify/40 bg-raised p-4";

function SwitchChoice({ agents, value, pending, onChange }: ChoiceProps) {
  return (
    <fieldset disabled={pending} className="grid gap-3 sm:grid-cols-3">
      <p className="flex flex-col gap-1 text-sm"><span className="text-xs text-ink-3">{AGENT_FIELD_LABEL}</span><span className="flex h-9 items-center text-ink">{agentLabel(value.agent)}</span></p>
      <ModelAndEffort agents={agents} value={value} onChange={onChange} />
    </fieldset>
  );
}

function SwitchActions({ pending, onConfirm, onDecline }: { pending: boolean; onConfirm: () => void; onDecline: () => void }) {
  return (
    <div className="flex flex-wrap gap-2">
      <Button type="button" disabled={pending} aria-busy={pending} onClick={onConfirm}>{CONFIRM_SWITCH_LABEL}</Button>
      <Button type="button" variant="outline" disabled={pending} aria-busy={pending} onClick={onDecline}>{DECLINE_SWITCH_LABEL}</Button>
    </div>
  );
}

function DecidableSwitch({ pending, agents, sessionChoice, onDecide }: Pick<Props, "pending" | "agents" | "sessionChoice" | "onDecide">) {
  const [choice, setChoice] = useState(sessionChoice ?? null);
  const [reviewer, setReviewer] = useState<ReviewerChoice>(SAME_REVIEWER);
  const selectable = agents && choice ? { agents, value: choice } : null;
  const confirm = () => (selectable ? onDecide("confirm", { model: selectable.value.model, effort: selectable.value.effort }, reviewer) : onDecide("confirm"));
  return (
    <>
      {selectable && <SwitchChoice agents={selectable.agents} value={selectable.value} pending={pending} onChange={setChoice} />}
      {selectable && <ReviewerChoiceField agents={selectable.agents} value={reviewer} fallback={selectable.value} disabled={pending} onChange={setReviewer} />}
      <SwitchActions pending={pending} onConfirm={confirm} onDecline={() => onDecide("decline")} />
    </>
  );
}

export function RouteSwitchCard({ proposal, canDecide, pending, error, agents, sessionChoice, onDecide }: Props) {
  const decidable = proposal.state === "pending" && canDecide;
  return (
    <section aria-label={ROUTE_SWITCH_CARD_LABEL} className={FRAME}>
      <p className="text-xs font-semibold text-ink-3">{routeTrail(proposal.fromRoute, proposal.toRoute)}</p>
      <p className="text-[15px] font-medium text-ink [overflow-wrap:anywhere]">{proposal.summary}</p>
      <ul aria-label={ROUTE_SWITCH_REASONS_LABEL} className="list-disc space-y-1 pl-5 text-sm leading-relaxed text-ink-2 [overflow-wrap:anywhere]">
        {proposal.reasons.map((reason, index) => <li key={`${index}:${reason}`}>{reason}</li>)}
      </ul>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      {decidable ? <DecidableSwitch pending={pending} agents={agents} sessionChoice={sessionChoice} onDecide={onDecide} /> : <p className="text-xs text-ink-3">{switchStateNote(proposal)}</p>}
    </section>
  );
}
