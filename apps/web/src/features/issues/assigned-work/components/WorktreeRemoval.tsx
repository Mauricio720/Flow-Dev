"use client";

import { useId, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import type { PublicationStageView } from "../publicationContract";
import { REMOVE_CONFIRM_LABEL, REMOVE_CONFIRM_TEXT, REMOVE_WORKTREE_LABEL } from "../publicationCopy";
import { removeBlockText } from "../publicationModel";
import { ReviewConfirm } from "./ReviewConfirm";

type Props = { stage: PublicationStageView; onRemove: () => Promise<string | null> };

export function WorktreeRemoval({ stage, onRemove }: Props) {
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const reasonId = useId();
  const blocked = removeBlockText(stage);
  const confirm = async () => {
    setBusy(true);
    const message = await onRemove();
    setBusy(false);
    setConfirming(false);
    setFailure(message);
  };
  return (
    <div className="space-y-2">
      <Button ref={trigger} type="button" variant="outline" disabled={busy || blocked !== null} aria-describedby={blocked ? reasonId : undefined} onClick={() => setConfirming(true)}>{REMOVE_WORKTREE_LABEL}</Button>
      {blocked ? <p id={reasonId} className="text-sm text-ink-2">{blocked}</p> : null}
      {failure ? <p role="alert" className="text-sm text-destructive">{failure}</p> : null}
      {confirming ? <ReviewConfirm message={REMOVE_CONFIRM_TEXT} confirmLabel={REMOVE_CONFIRM_LABEL} trigger={trigger} busy={busy} destructive onConfirm={() => void confirm()} onCancel={() => setConfirming(false)} /> : null}
    </div>
  );
}
