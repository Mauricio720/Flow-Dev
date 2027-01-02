"use client";

import { useState } from "react";
import { taskFailure } from "@/lib/tasks/taskFailure";
import { adjustMapProposal, concludeMapReconciliation, decideMapProposal, retryMapProposal, type DecisionInput, type MapReconciliationView } from "../mapReconciliationClient";
import { MAP_ACTION_FAILED, MAP_CONFLICT, outdatedText } from "../mapReconciliationCopy";
import type { TerminalScope } from "../terminalContract";

function failureText(error: unknown, fresh: MapReconciliationView | null) {
  const { reason, code } = taskFailure(error);
  if (reason === "map_proposal_outdated") return outdatedText(fresh?.targets.filter((target) => target.preparing).map((target) => target.name) ?? []);
  return code === "CONFLICT" ? MAP_CONFLICT : MAP_ACTION_FAILED;
}

export function useMapDecision(scope: TerminalScope, reload: () => Promise<MapReconciliationView | null>) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  async function run(command: () => Promise<unknown>) {
    setBusy(true);
    setMessage(null);
    const failure = await command().then(() => null, (error: unknown) => ({ error }));
    const fresh = await reload();
    if (failure) setMessage(failureText(failure.error, fresh));
    setBusy(false);
    return !failure;
  }
  return {
    busy,
    message,
    decide: (input: DecisionInput) => run(() => decideMapProposal(scope, input)),
    adjust: (input: { linkId: string; version: number; request: string }) => run(() => adjustMapProposal(scope, input)),
    retry: () => run(() => retryMapProposal(scope)),
    conclude: (version: number) => run(() => concludeMapReconciliation(scope, version)),
  };
}
