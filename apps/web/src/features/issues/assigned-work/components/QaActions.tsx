"use client";

import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import type { QaTab } from "../hooks/useQaTab";
import type { AgentOption } from "../terminalContract";
import type { QaAction, QaCycleView } from "../qaContract";
import { END_QA_LABEL, QA_ACCEPT_LABEL, QA_APPLYING, QA_FIX_LABEL, QA_RETRY_LABEL, STOP_QA_LABEL } from "../qaCopy";
import { qaActions } from "../qaModel";
import { QaConfirm } from "./QaConfirm";
import { QaRetryFields } from "./QaRetryFields";

type Props = { cycle: QaCycleView; agents: AgentOption[]; request: QaTab["request"] };

const ACTION_LABEL: Record<QaAction, string> = { stop: STOP_QA_LABEL, retry: QA_RETRY_LABEL, accept: QA_ACCEPT_LABEL, fix: QA_FIX_LABEL };
const PRIMARY_ACTIONS: readonly QaAction[] = ["retry", "accept"];

export function QaActions({ cycle, agents, request }: Props) {
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [retryAgents, setRetryAgents] = useState({ qa: cycle.qa, executor: cycle.executor });
  const trigger = useRef<HTMLButtonElement>(null);
  const actions = qaActions(cycle);
  const run = async (action: QaAction) => {
    setConfirming(false);
    setBusy(true);
    setMessage(await request(cycle.id, cycle.revision, action, action === "retry" ? retryAgents : undefined));
    setBusy(false);
  };
  if (cycle.pending) return <p role="status" className="text-sm text-ink-2">{QA_APPLYING}</p>;
  if (actions.length === 0 && !message) return null;
  const needsConfirm = (action: QaAction) => action === "stop" && cycle.state !== "failed";
  const labelOf = (action: QaAction) => (action === "stop" && cycle.state === "failed" ? END_QA_LABEL : ACTION_LABEL[action]);
  return (
    <div className="space-y-2">
      {actions.includes("retry") ? <QaRetryFields agents={agents} value={retryAgents} disabled={busy} onChange={setRetryAgents} /> : null}
      <div className="flex flex-wrap gap-2">
        {actions.map((action) => <Button key={action} ref={needsConfirm(action) ? trigger : undefined} type="button" variant={PRIMARY_ACTIONS.includes(action) ? "default" : "outline"} disabled={busy} onClick={() => (needsConfirm(action) ? setConfirming(true) : void run(action))}>{labelOf(action)}</Button>)}
      </div>
      {message ? <p role="alert" className="text-sm text-destructive">{message}</p> : null}
      {confirming ? <QaConfirm confirm={{ kind: "stop" }} trigger={trigger} busy={busy} onConfirm={() => void run("stop")} onCancel={() => setConfirming(false)} /> : null}
    </div>
  );
}
