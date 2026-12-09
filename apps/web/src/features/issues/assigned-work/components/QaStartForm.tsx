"use client";

import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { useQaStartFlow } from "../hooks/useQaStartFlow";
import type { QaStartChoices, QaStartOutcome } from "../hooks/useQaActions";
import type { QaGetView } from "../qaContract";
import { QA_CANCEL_LABEL, QA_EXECUTOR_FIELD_LABEL, QA_FIELD_LABEL, START_QA_LABEL } from "../qaCopy";
import { qaGateNote } from "../qaGateCopy";
import type { AgentOption } from "../terminalContract";
import { AgentChoiceField } from "./AgentChoiceField";
import { QaConfirm } from "./QaConfirm";

type Props = { view: QaGetView; agents: AgentOption[]; onStart: (input: QaStartChoices) => Promise<QaStartOutcome>; onCancel?: () => void };

export function QaStartForm({ view, agents, onStart, onCancel }: Props) {
  const [qa, setQa] = useState(view.defaults.qa);
  const [executor, setExecutor] = useState(view.defaults.executor);
  const flow = useQaStartFlow(onStart, { qa, executor });
  const trigger = useRef<HTMLButtonElement>(null);
  const note = qaGateNote(view.gate.reason);
  return (
    <div className="space-y-4">
      <fieldset className="space-y-2"><legend className="text-sm font-medium text-ink">{QA_FIELD_LABEL}</legend><AgentChoiceField compact agents={agents} value={qa} onChange={setQa} /></fieldset>
      <fieldset className="space-y-2"><legend className="text-sm font-medium text-ink">{QA_EXECUTOR_FIELD_LABEL}</legend><AgentChoiceField compact agents={agents} value={executor} onChange={setExecutor} /></fieldset>
      {note ? <p className="text-sm text-ink-2">{note}</p> : null}
      <div className="flex flex-wrap gap-2">
        <Button ref={trigger} type="button" disabled={flow.busy || !view.gate.open} onClick={() => void flow.start()}>{START_QA_LABEL}</Button>
        {onCancel ? <Button type="button" variant="ghost" disabled={flow.busy} onClick={onCancel}>{QA_CANCEL_LABEL}</Button> : null}
      </div>
      {flow.failure ? <p role="alert" className="text-sm text-destructive">{flow.failure}</p> : null}
      {flow.openSessions !== null ? <QaConfirm confirm={{ kind: "sessions", count: flow.openSessions }} trigger={trigger} onConfirm={() => void flow.confirm()} onCancel={flow.cancel} /> : null}
    </div>
  );
}
