import { TRPC_UNAUTHORIZED } from "@/lib/projects/contract";
import { trpc } from "@/lib/trpc/client";
import { trpcCode } from "@/lib/trpc/error";
import { GENERIC_FAILURE_MESSAGE, INVALID_EMAIL_MESSAGE, NOT_CONFIGURED_NOTICE, TELEGRAM_NOT_CONFIGURED_NOTICE, TOO_MANY_MESSAGE } from "./notificationsCopy";
import { toNotificationSettings, type AlertChange, type NotificationChannel, type NotificationGroup, type NotificationSettings, type RawNotificationSettings } from "./types";

export type NotificationFailure = { kind: "unauthorized" } | { kind: "failed"; reason: string | null; message: string };
export type NotificationOutcome = { kind: "saved"; settings: NotificationSettings } | NotificationFailure;
export type AlertsOutcome = { kind: "saved"; alerts: NotificationSettings["alerts"] } | NotificationFailure;
export type ChannelChange = { channel: NotificationChannel; enabled?: boolean; groups?: Partial<Record<NotificationGroup, boolean>> };
export type TelegramInvite = { url: string; expiresAt: string };

const FAILURE_MESSAGES: Record<string, string> = { invalid_email: INVALID_EMAIL_MESSAGE, too_many_requests: TOO_MANY_MESSAGE, not_configured: NOT_CONFIGURED_NOTICE, telegram_not_configured: TELEGRAM_NOT_CONFIGURED_NOTICE };

function failure(error: unknown): NotificationFailure {
  if (trpcCode(error) === TRPC_UNAUTHORIZED) return { kind: "unauthorized" };
  const reason = error instanceof Error ? error.message : null;
  return { kind: "failed", reason, message: (reason && FAILURE_MESSAGES[reason]) || GENERIC_FAILURE_MESSAGE };
}

async function saved(request: Promise<RawNotificationSettings>): Promise<NotificationOutcome> {
  try {
    return { kind: "saved", settings: toNotificationSettings(await request) };
  } catch (error) {
    return failure(error);
  }
}

export function requestSaveEmail(email: string) {
  if (email.trim().length > 254) return Promise.resolve({ kind: "failed" as const, reason: "invalid_email", message: INVALID_EMAIL_MESSAGE });
  return saved(trpc.notifications.settings.saveEmail.mutate({ email }));
}
export const requestResendConfirmation = () => saved(trpc.notifications.settings.resendConfirmation.mutate());
export const requestUpdateChannel = (change: ChannelChange) => saved(trpc.notifications.settings.updateChannel.mutate(change));
export const requestSettings = () => saved(trpc.notifications.settings.get.query());
export const requestUnlinkTelegram = () => saved(trpc.notifications.telegram.unlink.mutate());

export async function requestUpdateAlerts(change: AlertChange): Promise<AlertsOutcome> {
  try {
    return { kind: "saved", alerts: await trpc.notifications.settings.updateAlerts.mutate(change) };
  } catch (error) {
    return failure(error);
  }
}

export async function requestTelegramLink(): Promise<{ kind: "invited"; invite: TelegramInvite } | NotificationFailure> {
  try {
    const link = await trpc.notifications.telegram.createLink.mutate();
    return { kind: "invited", invite: { url: link.url, expiresAt: new Date(link.expiresAt).toISOString() } };
  } catch (error) {
    return failure(error);
  }
}

export async function requestUnsubscribe(token: string): Promise<{ kind: "done" } | NotificationFailure> {
  try {
    await trpc.notifications.unsubscribe.mutate({ token });
    return { kind: "done" };
  } catch (error) {
    return failure(error);
  }
}
