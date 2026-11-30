"use client";

import { useEffect, useRef } from "react";
import { useSessionDialog } from "../sessionDialogContext";
import type { QaStartChoices, QaStartOutcome } from "./useQaActions";

type Start = (input: QaStartChoices) => Promise<QaStartOutcome>;

export function useStartedQaDialog(start: Start, sessionId: string | null) {
  const dialog = useSessionDialog();
  const awaiting = useRef(false);
  useEffect(() => {
    if (!awaiting.current || !sessionId) return;
    awaiting.current = false;
    dialog?.show(sessionId);
  }, [sessionId, dialog]);
  return async (input: QaStartChoices) => {
    awaiting.current = true;
    const outcome = await start(input);
    if (outcome.kind !== "started") awaiting.current = false;
    return outcome;
  };
}
