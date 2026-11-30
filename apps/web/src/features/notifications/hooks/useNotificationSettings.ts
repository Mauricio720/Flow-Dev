"use client";

import { useState } from "react";
import { requestResendConfirmation, requestSaveEmail, requestUpdateSwitches, type NotificationOutcome, type SwitchChange } from "../notificationsClient";
import type { NotificationSettings } from "../types";
import { useNotificationSessionExpiry } from "./useNotificationSessionExpiry";

export function useNotificationSettings(initial: NotificationSettings) {
  const leave = useNotificationSessionExpiry();
  const [settings, setSettings] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  async function run(request: () => Promise<NotificationOutcome>) {
    if (busy) return;
    setBusy(true);
    setMessage(null);
    const outcome = await request();
    setBusy(false);
    if (outcome.kind === "saved") return setSettings(outcome.settings);
    if (outcome.kind === "unauthorized") return leave();
    setMessage(outcome.message);
  }
  return {
    settings,
    busy,
    message,
    saveEmail: (email: string) => run(() => requestSaveEmail(email)),
    resend: () => run(requestResendConfirmation),
    change: (change: SwitchChange) => run(() => requestUpdateSwitches(change)),
  };
}

export type NotificationSettingsState = ReturnType<typeof useNotificationSettings>;
