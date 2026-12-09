"use client";

import { useRef, useState } from "react";
import type { PublicationStartInput } from "../hooks/usePublicationActions";
import type { PublicationBarAction } from "../publicationBarModel";
import type { PublicationStageView } from "../publicationContract";
import { START_ACTION_LABEL } from "../publicationCopy";
import type { AgentOption } from "../terminalContract";
import { BarAction } from "./BarAction";
import { PublicationForm, type PublicationStartKind } from "./PublicationForm";
import { StartFormDialog } from "./StartFormDialog";

type Props = { view: PublicationStageView; agents: AgentOption[]; action: PublicationBarAction | null; start: (input: PublicationStartInput) => Promise<string | null>; disabledReason?: string };

const DEFAULT_ACTION: PublicationStartKind = "publish";

export function PublicationStartAction({ view, agents, action, start, disabledReason }: Props) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const startAction = (action ?? DEFAULT_ACTION) as PublicationStartKind;
  const submit = async (input: PublicationStartInput) => {
    setBusy(true);
    const failure = await start(input);
    setBusy(false);
    if (failure === null) setOpen(false);
    return failure;
  };
  return (
    <>
      {action ? <BarAction ref={trigger} type="button" size="sm" variant="publish" disabledReason={disabledReason} onClick={() => setOpen(true)}>{START_ACTION_LABEL[startAction]}</BarAction> : null}
      {open ? <StartFormDialog title={START_ACTION_LABEL[startAction]} trigger={trigger} busy={busy} onClose={() => setOpen(false)}>{(close) => <PublicationForm stage={view} agents={agents} action={startAction} onStart={submit} onCancel={close} />}</StartFormDialog> : null}
    </>
  );
}
