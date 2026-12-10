"use client";

import { useState } from "react";
import { requestResendConfirmation, requestSaveEmail, requestUnlinkTelegram, requestUpdateAlerts, requestUpdateChannel, type AlertsOutcome, type ChannelChange, type NotificationOutcome } from "../notificationsClient";
import type { AlertChange, NotificationSettings } from "../types";
import { useNotificationActions, type ActionScope } from "./useNotificationActions";
import { useTelegramInvite } from "./useTelegramInvite";

type SavedOutcome = Extract<NotificationOutcome, { kind: "saved" }>;
type SavedAlerts = Extract<AlertsOutcome, { kind: "saved" }>;

export function useNotificationSettings(initial: NotificationSettings) {
  const [settings, setSettings] = useState(initial);
  const actions = useNotificationActions();
  const telegram = useTelegramInvite({ linked: settings.telegram.linked, actions, onSettings: setSettings });
  async function save(scope: ActionScope, request: () => Promise<NotificationOutcome>) {
    const outcome = await actions.run<SavedOutcome>(scope, request);
    if (outcome) setSettings(outcome.settings);
  }
  async function changeAlerts(change: AlertChange) {
    const outcome = await actions.run<SavedAlerts>("alerts", () => requestUpdateAlerts(change));
    if (outcome) setSettings((current) => ({ ...current, alerts: outcome.alerts }));
  }
  return {
    settings,
    changeAlerts,
    busy: actions.busy,
    messageFor: actions.messageFor,
    telegramInvite: telegram.invite,
    connectTelegram: telegram.create,
    disconnectTelegram: () => { telegram.forget(); return save("telegram", requestUnlinkTelegram); },
    saveEmail: (email: string) => save("email", () => requestSaveEmail(email)),
    resend: () => save("email", requestResendConfirmation),
    change: (change: ChannelChange) => save("channels", () => requestUpdateChannel(change)),
  };
}

export type NotificationSettingsState = ReturnType<typeof useNotificationSettings>;
