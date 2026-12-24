"use client";

import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import type { RegressionStartChoices, RegressionStartOutcome } from "../hooks/useRegressionActions";
import { useRegressionStartFlow } from "../hooks/useRegressionStartFlow";
import { qaGateNote } from "../qaGateCopy";
import type { RegressionGetView } from "../regressionContract";
import { REGRESSION_CANCEL_LABEL, REGRESSION_EXECUTOR_FIELD_LABEL, REGRESSION_RUNNER_FIELD_LABEL, REGRESSION_START_ANYWAY_LABEL, regressionOpenSessionsConfirmText } from "../regressionCopy";
import type { AgentOption } from "../terminalContract";
import { AgentChoiceField } from "./AgentChoiceField";
import { ReviewConfirm } from "./ReviewConfirm";

type Props = { view: RegressionGetView; agents: AgentOption[]; submitLabel: string; onStart: (input: RegressionStartChoices) => Promise<RegressionStartOutcome>; onCancel: () => void };

export function RegressionStartForm({ view, agents, submitLabel, onStart, onCancel }: Props) {
  const [runner, setRunner] = useState(view.defaults.runner);
  const [executor, setExecutor] = useState(view.defaults.executor);
  const flow = useRegressionStartFlow(onStart, { runner, executor });
  const trigger = useRef<HTMLButtonElement>(null);
  const note = qaGateNote(view.gate.reason);
  return (
    <div className="space-y-4">
      <fieldset className="space-y-2"><legend className="text-sm font-medium text-ink">{REGRESSION_RUNNER_FIELD_LABEL}</legend><AgentChoiceField compact agents={agents} value={runner} onChange={setRunner} /></fieldset>
      <fieldset className="space-y-2"><legend className="text-sm font-medium text-ink">{REGRESSION_EXECUTOR_FIELD_LABEL}</legend><AgentChoiceField compact agents={agents} value={executor} onChange={setExecutor} /></fieldset>
      {note ? <p className="text-sm text-ink-2">{note}</p> : null}
      <div className="flex flex-wrap gap-2">
        <Button ref={trigger} type="button" disabled={flow.busy || !view.gate.open} onClick={() => void flow.start()}>{submitLabel}</Button>
        <Button type="button" variant="ghost" disabled={flow.busy} onClick={onCancel}>{REGRESSION_CANCEL_LABEL}</Button>
      </div>
      {flow.failure ? <p role="alert" className="text-sm text-destructive">{flow.failure}</p> : null}
      {flow.openSessions !== null ? <ReviewConfirm message={regressionOpenSessionsConfirmText(flow.openSessions)} confirmLabel={REGRESSION_START_ANYWAY_LABEL} trigger={trigger} onConfirm={() => void flow.confirm()} onCancel={flow.cancel} /> : null}
    </div>
  );
}
