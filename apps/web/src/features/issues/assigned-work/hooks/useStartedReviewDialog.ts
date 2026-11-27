"use client";

import { useEffect, useRef } from "react";
import { useSessionDialog } from "../sessionDialogContext";
import type { ReviewStartInput, ReviewStartOutcome } from "./useReviewActions";

type Start = (input: ReviewStartInput) => Promise<ReviewStartOutcome>;

export function useStartedReviewDialog(start: Start, stepSessionId: string | null) {
  const dialog = useSessionDialog();
  const awaiting = useRef(false);
  useEffect(() => {
    if (!awaiting.current || !stepSessionId) return;
    awaiting.current = false;
    dialog?.show(stepSessionId);
  }, [stepSessionId, dialog]);
  return async (input: ReviewStartInput) => {
    awaiting.current = true;
    const outcome = await start(input);
    if (outcome.kind !== "started") awaiting.current = false;
    return outcome;
  };
}
