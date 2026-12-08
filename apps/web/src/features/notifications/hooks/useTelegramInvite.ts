"use client";

import { useState } from "react";
import { usePolling } from "@/hooks/usePolling";
import { requestSettings, requestTelegramLink, type TelegramInvite } from "../notificationsClient";
import type { NotificationSettings } from "../types";
import type { NotificationActions } from "./useNotificationActions";

export const TELEGRAM_LINK_POLL_INTERVAL_MS = 3_000;
type Input = { linked: boolean; actions: NotificationActions; onSettings: (settings: NotificationSettings) => void };

export function useTelegramInvite({ linked, actions, onSettings }: Input) {
  const [invite, setInvite] = useState<TelegramInvite | null>(null);
  const waiting = invite !== null && !linked;
  async function checkConnection() {
    if (!invite || Date.now() >= new Date(invite.expiresAt).getTime()) return setInvite(null);
    const generation = actions.generation.current;
    const outcome = await requestSettings();
    if (outcome.kind === "saved" && generation === actions.generation.current) onSettings(outcome.settings);
  }
  usePolling(() => void checkConnection(), waiting ? TELEGRAM_LINK_POLL_INTERVAL_MS : null);
  async function create() {
    const outcome = await actions.run("telegram", requestTelegramLink);
    if (outcome) setInvite(outcome.invite);
  }
  return { invite: waiting ? invite : null, create, forget: () => setInvite(null) };
}
