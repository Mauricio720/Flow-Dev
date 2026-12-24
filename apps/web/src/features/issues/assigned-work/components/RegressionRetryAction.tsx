"use client";

import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import type { RegressionAgents } from "../hooks/useRegressionActions";
import type { RegressionRequestControls } from "../hooks/useRegressionRequest";
import { REGRESSION_ACTION_LABEL } from "../regressionCopy";
import type { AgentOption } from "../terminalContract";
import { RegressionRetryForm } from "./RegressionRetryForm";
import { StartFormDialog } from "./StartFormDialog";

type Props = { current: RegressionAgents; agents: AgentOption[]; controls: RegressionRequestControls; visible: boolean; primary: boolean; onMessage: (message: string | null) => void };

export function RegressionRetryAction({ current, agents, controls, visible, primary, onMessage }: Props) {
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState(current);
  const [failure, setFailure] = useState<string | null>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const label = REGRESSION_ACTION_LABEL.retry;
  const openDialog = () => { setValue(current); setFailure(null); setOpen(true); };
  const submit = async () => {
    const message = await controls.run("retry", value);
    setFailure(message);
    if (message !== null) return;
    onMessage(null);
    setOpen(false);
  };
  const form = (close: () => void) => <RegressionRetryForm agents={agents} value={value} disabled={controls.busy} failure={failure} onChange={setValue} onSubmit={() => void submit()} onCancel={close} />;
  return (
    <>
      {visible ? <Button ref={trigger} type="button" size="sm" variant={primary ? "default" : "outline"} disabled={controls.busy} onClick={openDialog}>{label}</Button> : null}
      {open ? <StartFormDialog title={label} trigger={trigger} busy={controls.busy} onClose={() => setOpen(false)}>{form}</StartFormDialog> : null}
    </>
  );
}
