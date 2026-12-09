import { CONFIRM_EMAIL_REASON, CONNECT_TELEGRAM_REASON, TELEGRAM_NOT_CONFIGURED_NOTICE } from "./notificationsCopy";
import type { NotificationChannel, NotificationSettings } from "./types";

const EVERYTHING_ON = { waiting: true, completed: true, failures: true };

export function channelColumn(settings: NotificationSettings, channel: NotificationChannel) {
  const stored = settings.channels[channel];
  const turnsOnWhenConnected = channel === "telegram" && !settings.telegram.linked;
  const shown = turnsOnWhenConnected ? { ...stored, enabled: true, groups: EVERYTHING_ON } : stored;
  return { ...shown, channel, reason: stored.available ? null : unavailableReason(settings, channel) };
}

function unavailableReason(settings: NotificationSettings, channel: NotificationChannel) {
  if (channel === "email") return CONFIRM_EMAIL_REASON;
  return settings.telegram.linked ? TELEGRAM_NOT_CONFIGURED_NOTICE : CONNECT_TELEGRAM_REASON;
}

export type ChannelColumn = ReturnType<typeof channelColumn>;
