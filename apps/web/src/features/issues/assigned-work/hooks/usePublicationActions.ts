"use client";

import { useRef } from "react";
import { removeWorktree, startPublication } from "../publicationClient";
import type { PublicationStageView, PublicationStartBody } from "../publicationContract";
import { PUBLICATION_START_FAILED, WORKTREE_REMOVE_FAILED, publicationFailureMessage } from "../publicationCopy";
import type { TerminalScope } from "../terminalContract";

export type PublicationStartInput = Omit<PublicationStartBody, "requestKey">;
type Effects = { read: () => Promise<void>; refresh: () => Promise<void>; removed: (stage: PublicationStageView, branchWarning: string | null) => void };

export function usePublicationActions(scope: TerminalScope, effects: Effects) {
  const requestKey = useRef(crypto.randomUUID());
  const start = async (input: PublicationStartInput): Promise<string | null> => {
    try {
      await startPublication(scope, { ...input, requestKey: requestKey.current });
      requestKey.current = crypto.randomUUID();
      await effects.read();
      await effects.refresh();
      return null;
    } catch (error) {
      await effects.read();
      return publicationFailureMessage(error, PUBLICATION_START_FAILED);
    }
  };
  const remove = async (): Promise<string | null> => {
    try {
      const { branchWarning, ...stage } = await removeWorktree(scope, crypto.randomUUID());
      effects.removed(stage, branchWarning);
      await effects.refresh();
      return null;
    } catch (error) {
      await effects.read();
      return publicationFailureMessage(error, WORKTREE_REMOVE_FAILED);
    }
  };
  return { start, remove };
}
