"use client";

import { useRef, useState } from "react";
import type { RegressionStartChoices, RegressionStartOutcome } from "../hooks/useRegressionActions";
import type { RegressionGetView } from "../regressionContract";
import { REGRESSION_ACTION_LABEL, REGRESSION_START_DIALOG_TITLE } from "../regressionCopy";
import type { AgentOption } from "../terminalContract";
import { BarAction } from "./BarAction";
import { RegressionStartForm } from "./RegressionStartForm";
import { StartFormDialog } from "./StartFormDialog";

type Props = { view: RegressionGetView; agents: AgentOption[]; start: (input: RegressionStartChoices) => Promise<RegressionStartOutcome>; action: "start" | "rerun"; visible: boolean; primary: boolean; disabledReason?: string; triggerLabel?: string };

export function RegressionStartAction({ view, agents, start, action, visible, primary, disabledReason, triggerLabel }: Props) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const label = REGRESSION_ACTION_LABEL[action];
  const title = action === "start" ? REGRESSION_START_DIALOG_TITLE : label;
  const submit = async (input: RegressionStartChoices) => {
    setBusy(true);
    const outcome = await start(input);
    setBusy(false);
    if (outcome.kind === "started") setOpen(false);
    return outcome;
  };
  return (
    <>
      {visible ? <BarAction ref={trigger} type="button" size="sm" variant={primary ? "default" : "outline"} disabledReason={disabledReason} onClick={() => setOpen(true)}>{triggerLabel ?? label}</BarAction> : null}
      {open ? <StartFormDialog title={title} trigger={trigger} busy={busy} onClose={() => setOpen(false)}>{(close) => <RegressionStartForm view={view} agents={agents} submitLabel={label} onStart={submit} onCancel={close} />}</StartFormDialog> : null}
    </>
  );
}
