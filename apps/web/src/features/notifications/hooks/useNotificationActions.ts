"use client";

import { useRef, useState } from "react";
import type { NotificationFailure } from "../notificationsClient";
import { useNotificationSessionExpiry } from "./useNotificationSessionExpiry";

export type ActionScope = "email" | "channels" | "telegram" | "alerts";
type Success = { kind: "saved" | "invited" };

export function useNotificationActions() {
  const leave = useNotificationSessionExpiry();
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<{ scope: ActionScope; message: string } | null>(null);
  const generation = useRef(0);
  async function run<T extends Success>(scope: ActionScope, request: () => Promise<T | NotificationFailure>): Promise<T | null> {
    if (busy) return null;
    setBusy(true);
    setFailure(null);
    generation.current += 1;
    const outcome = await request();
    setBusy(false);
    if (outcome.kind === "unauthorized") leave();
    if (outcome.kind === "failed") setFailure({ scope, message: outcome.message });
    return outcome.kind === "unauthorized" || outcome.kind === "failed" ? null : outcome;
  }
  const messageFor = (scope: ActionScope) => (failure?.scope === scope ? failure.message : null);
  return { busy, run, messageFor, generation };
}

export type NotificationActions = ReturnType<typeof useNotificationActions>;
