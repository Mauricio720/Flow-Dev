"use client";

import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import type { QaRequestControls } from "../hooks/useQaRequest";
import type { QaRetryAgents } from "../hooks/useQaActions";
import type { QaCycleView } from "../qaContract";
import { QA_CANCEL_LABEL, QA_RETRY_LABEL } from "../qaCopy";
import type { AgentOption } from "../terminalContract";
import { QaRetryFields } from "./QaRetryFields";
import { StartFormDialog } from "./StartFormDialog";

type Props = { cycle: QaCycleView; agents: AgentOption[]; controls: QaRequestControls; visible: boolean; primary: boolean; onMessage: (message: string | null) => void };

const agentsOf = (cycle: QaCycleView): QaRetryAgents => ({ qa: cycle.qa, executor: cycle.executor });

export function QaRetryAction({ cycle, agents, controls, visible, primary, onMessage }: Props) {
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState(() => agentsOf(cycle));
  const [failure, setFailure] = useState<string | null>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const openDialog = () => {
    setValue(agentsOf(cycle));
    setFailure(null);
    setOpen(true);
  };
  const submit = async () => {
    const message = await controls.run("retry", value);
    setFailure(message);
    if (message !== null) return;
    onMessage(null);
    setOpen(false);
  };
  return (
    <>
      {visible ? <Button ref={trigger} type="button" size="sm" variant={primary ? "default" : "outline"} disabled={controls.busy} onClick={openDialog}>{QA_RETRY_LABEL}</Button> : null}
      {open ? (
        <StartFormDialog title={QA_RETRY_LABEL} trigger={trigger} busy={controls.busy} onClose={() => setOpen(false)}>
          {(close) => (
            <div className="space-y-4">
              <QaRetryFields agents={agents} value={value} disabled={controls.busy} onChange={setValue} />
              {failure ? <p role="alert" className="text-sm text-destructive">{failure}</p> : null}
              <div className="flex flex-wrap gap-2">
                <Button type="button" disabled={controls.busy} onClick={() => void submit()}>{QA_RETRY_LABEL}</Button>
                <Button type="button" variant="ghost" disabled={controls.busy} onClick={close}>{QA_CANCEL_LABEL}</Button>
              </div>
            </div>
          )}
        </StartFormDialog>
      ) : null}
    </>
  );
}
