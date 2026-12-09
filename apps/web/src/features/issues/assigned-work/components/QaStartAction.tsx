"use client";

import { useRef, useState } from "react";
import type { QaStartChoices, QaStartOutcome } from "../hooks/useQaActions";
import type { QaGetView } from "../qaContract";
import { START_QA_LABEL } from "../qaCopy";
import type { AgentOption } from "../terminalContract";
import { BarAction } from "./BarAction";
import { QaStartForm } from "./QaStartForm";
import { StartFormDialog } from "./StartFormDialog";

type Props = { view: QaGetView; agents: AgentOption[]; start: (input: QaStartChoices) => Promise<QaStartOutcome>; visible: boolean; primary: boolean; disabledReason?: string };

export function QaStartAction({ view, agents, start, visible, primary, disabledReason }: Props) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const submit = async (input: QaStartChoices) => {
    setBusy(true);
    const outcome = await start(input);
    setBusy(false);
    if (outcome.kind === "started") setOpen(false);
    return outcome;
  };
  return (
    <>
      {visible ? <BarAction ref={trigger} type="button" size="sm" variant={primary ? "default" : "outline"} disabledReason={disabledReason} onClick={() => setOpen(true)}>{START_QA_LABEL}</BarAction> : null}
      {open ? <StartFormDialog title={START_QA_LABEL} trigger={trigger} busy={busy} onClose={() => setOpen(false)}>{(close) => <QaStartForm view={view} agents={agents} onStart={submit} onCancel={close} />}</StartFormDialog> : null}
    </>
  );
}
