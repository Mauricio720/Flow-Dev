"use client";

import { useRef, useState } from "react";
import { mapClient } from "../mapClient";
import type { MapPendingRemoval } from "../mapContract";
import { failureMessage } from "./failureMessage";

export function useRemoval(projectId: string, onResolved: () => Promise<void>) {
  const [busy, setBusy] = useState(false);
  const [changedHash, setChangedHash] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const inFlight = useRef(false);
  async function run(work: () => Promise<unknown>) {
    if (inFlight.current) return;
    inFlight.current = true;
    setBusy(true);
    setError(null);
    try { await work(); }
    catch (failure) { setError(failureMessage(failure)); }
    finally {
      await onResolved();
      inFlight.current = false;
      setBusy(false);
    }
  }
  const confirm = ({ requestId, removal }: MapPendingRemoval) => run(async () => {
    const result = await mapClient.confirmRemoval(projectId, requestId, removal.listHash);
    setChangedHash(result.changed ? result.removal.listHash : null);
  });
  const discard = ({ requestId }: MapPendingRemoval) => run(() => mapClient.discardRemoval(projectId, requestId));
  return { busy, changedHash, error, confirm, discard };
}
