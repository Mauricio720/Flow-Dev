"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { fetchTransferPreview, transferWork } from "../machineClient";
import type { TransferFailure, TransferPreview } from "../machineContract";
import { silentOwnerStopHint, transferFailure } from "../machineModel";
import type { TerminalScope } from "../terminalContract";

const STALE_PREVIEW_REASONS = ["machine_changed", "machine_transfer_active", "machine_branch_missing"];

function useTransferPreview({ projectId, taskId }: TerminalScope) {
  const [preview, setPreview] = useState<TransferPreview | null>(null);
  const [failure, setFailure] = useState<TransferFailure | null>(null);
  const load = useCallback(() => fetchTransferPreview({ projectId, taskId }).then(setPreview, (error) => setFailure(transferFailure(error))), [projectId, taskId]);
  useEffect(() => {
    void load();
  }, [load]);
  return { preview, failure, setFailure, load };
}

function requestOf(scope: TerminalScope, preview: TransferPreview) {
  return { ...scope, version: preview.version, force: preview.forceable, withoutRemote: preview.branch.remote === "missing" };
}

export function useSilentOwnerHint({ projectId, taskId }: TerminalScope) {
  return useCallback(() => fetchTransferPreview({ projectId, taskId }).then(silentOwnerStopHint, () => null), [projectId, taskId]);
}

export function useWorkTransfer(scope: TerminalScope, refresh: () => Promise<void>) {
  const { preview, failure, setFailure, load } = useTransferPreview(scope);
  const [sending, setSending] = useState(false);
  const inFlight = useRef(false);
  async function refused(error: unknown) {
    const refusal = transferFailure(error);
    setFailure(refusal);
    if (refusal.reason && STALE_PREVIEW_REASONS.includes(refusal.reason)) await Promise.all([refresh(), load()]);
  }
  async function transfer() {
    if (inFlight.current || !preview) return;
    inFlight.current = true;
    setSending(true);
    setFailure(null);
    await transferWork(requestOf(scope, preview)).then(refresh, refused);
    inFlight.current = false;
    setSending(false);
  }
  return { preview, failure, sending, transfer };
}
