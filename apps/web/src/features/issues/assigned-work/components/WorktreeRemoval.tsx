"use client";

import { useRef, useState } from "react";
import { REMOVE_CONFIRM_LABEL, REMOVE_CONFIRM_TEXT, REMOVE_WORKTREE_LABEL } from "../publicationCopy";
import { BarAction } from "./BarAction";
import { ReviewConfirm } from "./ReviewConfirm";

type Props = { onRemove: () => Promise<string | null>; disabledReason?: string; onMessage: (message: string | null) => void };

export function WorktreeRemoval({ onRemove, disabledReason, onMessage }: Props) {
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const confirm = async () => {
    setBusy(true);
    onMessage(null);
    const message = await onRemove();
    setBusy(false);
    setConfirming(false);
    onMessage(message);
  };
  return (
    <>
      <BarAction ref={trigger} type="button" size="sm" variant="outline" disabled={busy} disabledReason={disabledReason} onClick={() => setConfirming(true)}>{REMOVE_WORKTREE_LABEL}</BarAction>
      {confirming ? <ReviewConfirm message={REMOVE_CONFIRM_TEXT} confirmLabel={REMOVE_CONFIRM_LABEL} trigger={trigger} busy={busy} destructive onConfirm={() => void confirm()} onCancel={() => setConfirming(false)} /> : null}
    </>
  );
}
