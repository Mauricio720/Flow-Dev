"use client";

import { useRef } from "react";
import { requestRegressionAction, startRegression } from "../regressionClient";
import type { RegressionAction, RegressionStartBody } from "../regressionContract";
import { REGRESSION_ACTION_FAILED, REGRESSION_START_FAILED } from "../regressionCopy";
import { isRegressionChanged, regressionFailureMessage, regressionSessionsOpenCount } from "../regressionFailure";
import type { TerminalScope } from "../terminalContract";

export type RegressionStartOutcome = { kind: "started" } | { kind: "sessions_open"; count: number } | { kind: "failed"; message: string };
export type RegressionStartChoices = Omit<RegressionStartBody, "requestKey">;
export type RegressionAgents = Pick<RegressionStartBody, "runner" | "executor">;

export function useRegressionActions(scope: TerminalScope, read: () => Promise<void>) {
  const requestKey = useRef(crypto.randomUUID());
  const start = async (input: RegressionStartChoices): Promise<RegressionStartOutcome> => {
    try {
      await startRegression(scope, { ...input, requestKey: requestKey.current });
      requestKey.current = crypto.randomUUID();
      await read();
      return { kind: "started" };
    } catch (error) {
      const count = regressionSessionsOpenCount(error);
      if (count !== null) return { kind: "sessions_open", count };
      if (isRegressionChanged(error)) await read();
      return { kind: "failed", message: regressionFailureMessage(error, REGRESSION_START_FAILED) };
    }
  };
  const request = async (cycleId: string, revision: number, action: RegressionAction, agents?: RegressionAgents): Promise<string | null> => {
    try {
      await requestRegressionAction(scope, { cycleId, revision, action, ...agents });
      await read();
      return null;
    } catch (error) {
      await read();
      return regressionFailureMessage(error, REGRESSION_ACTION_FAILED);
    }
  };
  return { start, request };
}
