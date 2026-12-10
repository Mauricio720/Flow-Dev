import type { ChannelSendFailure } from "../../application/notifications/channelSender";

export type TelegramFailure = ChannelSendFailure | { code: "conflict" } | { code: "bad_format"; transient: false };

type TelegramErrorResponse = { status: number; method: string; retryAfter?: number; description?: string };

export function translateTelegramError({ status, method, retryAfter, description }: TelegramErrorResponse): TelegramFailure {
  if (status === 409 && method === "getUpdates") return { code: "conflict" };
  if (status === 400 && description?.toLowerCase().includes("can't parse entities")) return { code: "bad_format", transient: false };
  if (status === 429) return { code: "rate_limited", transient: true, ...(retryAfter === undefined ? {} : { retryAfterSeconds: retryAfter }) };
  if (status >= 500) return { code: "unavailable", transient: true };
  if (status === 403) return { code: "blocked", transient: false };
  if (status === 401) return { code: "unauthorized", transient: false };
  return { code: "rejected", transient: false };
}
