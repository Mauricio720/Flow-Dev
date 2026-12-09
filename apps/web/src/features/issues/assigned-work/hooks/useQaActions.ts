"use client";

import { useRef } from "react";
import { requestQaAction, startQa } from "../qaClient";
import type { QaAction, QaStartBody } from "../qaContract";
import { QA_ACTION_FAILED, QA_START_FAILED } from "../qaCopy";
import { isQaChanged, qaFailureMessage, qaSessionsOpenCount } from "../qaFailure";
import type { TerminalScope } from "../terminalContract";

export type QaStartOutcome = { kind: "started" } | { kind: "sessions_open"; count: number } | { kind: "failed"; message: string };
export type QaStartChoices = Omit<QaStartBody, "requestKey">;
export type QaRetryAgents = Pick<QaStartBody, "qa" | "executor">;

export function useQaActions(scope: TerminalScope, read: () => Promise<void>) {
  const requestKey = useRef(crypto.randomUUID());
  const start = async (input: QaStartChoices): Promise<QaStartOutcome> => {
    try {
      await startQa(scope, { ...input, requestKey: requestKey.current });
      requestKey.current = crypto.randomUUID();
      await read();
      return { kind: "started" };
    } catch (error) {
      const count = qaSessionsOpenCount(error);
      if (count !== null) return { kind: "sessions_open", count };
      if (isQaChanged(error)) await read();
      return { kind: "failed", message: qaFailureMessage(error, QA_START_FAILED) };
    }
  };
  const request = async (cycleId: string, revision: number, action: QaAction, agents?: QaRetryAgents): Promise<string | null> => {
    try {
      await requestQaAction(scope, { cycleId, revision, action, ...agents });
      await read();
      return null;
    } catch (error) {
      await read();
      return qaFailureMessage(error, QA_ACTION_FAILED);
    }
  };
  return { start, request };
}
