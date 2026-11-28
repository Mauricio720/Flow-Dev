"use client";

import { useEffect, useRef } from "react";
import { useSessionDialog } from "../sessionDialogContext";
import type { PublicationStartInput } from "./usePublicationActions";

type Start = (input: PublicationStartInput) => Promise<string | null>;

export function useStartedPublicationDialog(start: Start, publishingSessionId: string | null) {
  const dialog = useSessionDialog();
  const awaiting = useRef(false);
  useEffect(() => {
    if (!awaiting.current || !publishingSessionId) return;
    awaiting.current = false;
    dialog?.show(publishingSessionId);
  }, [publishingSessionId, dialog]);
  return async (input: PublicationStartInput) => {
    awaiting.current = true;
    const failure = await start(input);
    if (failure) awaiting.current = false;
    return failure;
  };
}
