import type { ChannelSendFailure } from "../../application/notifications/channelSender";

export type TelegramFailure = ChannelSendFailure | { code: "conflict" };

export function translateTelegramError(status: number, method: string, retryAfter?: number): TelegramFailure {
  if (status === 409 && method === "getUpdates") return { code: "conflict" };
  if (status === 429) return { code: "rate_limited", transient: true, ...(retryAfter === undefined ? {} : { retryAfterSeconds: retryAfter }) };
  if (status >= 500) return { code: "unavailable", transient: true };
  if (status === 403) return { code: "blocked", transient: false };
  if (status === 401) return { code: "unauthorized", transient: false };
  return { code: "rejected", transient: false };
}
