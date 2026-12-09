"use client";

import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import type { ReviewStartInput } from "../hooks/useReviewActions";
import type { ReviewStage } from "../hooks/useReviewStage";
import { useStartedReviewDialog } from "../hooks/useStartedReviewDialog";
import type { ReviewGetView } from "../reviewContract";
import { START_REVIEW_LABEL } from "../reviewCopy";
import { ReviewStartForm } from "./ReviewStartForm";
import { StartFormDialog } from "./StartFormDialog";

type Props = { view: ReviewGetView; start: ReviewStage["start"]; visible: boolean; primary: boolean };

export function ReviewStartAction({ view, start, visible, primary }: Props) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const startWatched = useStartedReviewDialog(start, view.cycle?.step.sessionId ?? null);
  const submit = async (input: ReviewStartInput) => {
    setBusy(true);
    const outcome = await startWatched(input);
    setBusy(false);
    if (outcome.kind === "started") setOpen(false);
    return outcome;
  };
  return (
    <>
      {visible ? <Button ref={trigger} type="button" size="sm" variant={primary ? "default" : "outline"} onClick={() => setOpen(true)}>{START_REVIEW_LABEL}</Button> : null}
      {open ? <StartFormDialog title={START_REVIEW_LABEL} trigger={trigger} busy={busy} onClose={() => setOpen(false)}>{(close) => <ReviewStartForm view={view} onStart={submit} onCancel={close} />}</StartFormDialog> : null}
    </>
  );
}
