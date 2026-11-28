"use client";

import { useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { PublicationStartInput } from "../hooks/usePublicationActions";
import type { PublicationStageView } from "../publicationContract";
import { AGENT_LEGEND, BASE_FIELD_LABEL, BRANCH_LABEL, PUBLISH_LABEL, REPUBLISH_LABEL, RETRY_LABEL, createsBranchText, referenceText } from "../publicationCopy";
import { issueNumberOf, publishBlockText, type PublicationAction } from "../publicationModel";
import type { AgentOption } from "../terminalContract";
import { AgentChoiceField } from "./AgentChoiceField";

type StartAction = Exclude<PublicationAction, "remove">;
type Props = { stage: PublicationStageView; agents: AgentOption[]; action: StartAction; onStart: (input: PublicationStartInput) => Promise<string | null> };

const ACTION_LABEL: Record<StartAction, string> = { publish: PUBLISH_LABEL, retry: RETRY_LABEL, republish: REPUBLISH_LABEL };

function initialValues(stage: PublicationStageView) {
  return { baseBranch: stage.latest?.baseBranch ?? stage.defaults.baseBranch, choice: stage.latest?.choice ?? stage.defaults.choice };
}

export function PublicationForm({ stage, agents, action, onStart }: Props) {
  const [baseBranch, setBaseBranch] = useState(() => initialValues(stage).baseBranch);
  const [choice, setChoice] = useState(() => initialValues(stage).choice);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const baseId = useId();
  const reasonId = useId();
  const blocked = publishBlockText(stage);
  const { branch, createsBranchFrom, reference } = stage.defaults;
  const submit = async () => {
    setBusy(true);
    setFailure(await onStart({ baseBranch: baseBranch.trim(), choice }));
    setBusy(false);
  };
  return (
    <div className="space-y-4">
      <p className="text-sm text-ink-2">{BRANCH_LABEL}: <span className="font-mono text-ink">{branch}</span></p>
      {createsBranchFrom ? <p className="text-sm text-ink-2">{createsBranchText(branch, createsBranchFrom)}</p> : null}
      <div className="space-y-1"><label htmlFor={baseId} className="text-sm font-medium text-ink">{BASE_FIELD_LABEL}</label><Input id={baseId} value={baseBranch} maxLength={255} onChange={(event) => setBaseBranch(event.target.value)} /></div>
      <p className="text-sm text-ink">{referenceText(reference, issueNumberOf(branch))}</p>
      <fieldset className="space-y-2"><legend className="text-sm font-medium text-ink">{AGENT_LEGEND}</legend><AgentChoiceField compact agents={agents} value={choice} onChange={setChoice} /></fieldset>
      <Button type="button" variant="publish" disabled={busy || blocked !== null || baseBranch.trim() === ""} aria-describedby={blocked ? reasonId : undefined} onClick={() => void submit()}>{ACTION_LABEL[action]}</Button>
      {blocked ? <p id={reasonId} className="text-sm text-ink-2">{blocked}</p> : null}
      {failure ? <p role="alert" className="text-sm text-destructive">{failure}</p> : null}
    </div>
  );
}
