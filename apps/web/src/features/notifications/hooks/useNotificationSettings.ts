"use client";

import { useState } from "react";
import { requestResendConfirmation, requestSaveEmail, requestUnlinkTelegram, requestUpdateChannel, type ChannelChange, type NotificationOutcome } from "../notificationsClient";
import type { NotificationSettings } from "../types";
import { useNotificationActions, type ActionScope } from "./useNotificationActions";
import { useTelegramInvite } from "./useTelegramInvite";

type SavedOutcome = Extract<NotificationOutcome, { kind: "saved" }>;

export function useNotificationSettings(initial: NotificationSettings) {
  const [settings, setSettings] = useState(initial);
  const actions = useNotificationActions();
  const telegram = useTelegramInvite({ linked: settings.telegram.linked, actions, onSettings: setSettings });
  async function save(scope: ActionScope, request: () => Promise<NotificationOutcome>) {
    const outcome = await actions.run<SavedOutcome>(scope, request);
    if (outcome) setSettings(outcome.settings);
  }
  return {
    settings,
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
