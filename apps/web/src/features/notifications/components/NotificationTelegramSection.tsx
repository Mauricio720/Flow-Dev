"use client";

import { Button } from "@/components/ui/button";
import { formatFailureDate } from "../formatFailureDate";
import type { NotificationSettingsState } from "../hooks/useNotificationSettings";
import { CONNECT_TELEGRAM_LABEL, DISCONNECT_TELEGRAM_LABEL, TELEGRAM_HEADING, TELEGRAM_INTRO, TELEGRAM_NOT_CONFIGURED_NOTICE, connectedNote, telegramFailureNote, telegramLinkNote } from "../notificationsCopy";

const TIME_FORMAT: Intl.DateTimeFormatOptions = { hour: "2-digit", minute: "2-digit" };

function TelegramInviteLink({ invite }: { invite: NonNullable<NotificationSettingsState["telegramInvite"]> }) {
  return (
    <div role="status" className="flex flex-col gap-1 text-sm text-ink-2">
      <a href={invite.url} target="_blank" rel="noopener noreferrer" className="break-all font-mono text-[13px] text-lane-project-ink underline">{invite.url}</a>
      <p>{telegramLinkNote(new Date(invite.expiresAt).toLocaleTimeString("pt-BR", TIME_FORMAT))}</p>
    </div>
  );
}

function TelegramAction({ state }: { state: NotificationSettingsState }) {
  const { telegram } = state.settings;
  if (telegram.linked) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p role="status" className="text-sm text-ink">{connectedNote(telegram.displayName ?? TELEGRAM_HEADING)}</p>
        <Button type="button" variant="secondary" size="sm" disabled={state.busy} onClick={() => void state.disconnectTelegram()}>{DISCONNECT_TELEGRAM_LABEL}</Button>
      </div>
    );
  }
  if (!telegram.configured) return null;
  return <div><Button type="button" variant="secondary" size="sm" disabled={state.busy} onClick={() => void state.connectTelegram()}>{CONNECT_TELEGRAM_LABEL}</Button></div>;
}

export function NotificationTelegramSection({ state }: { state: NotificationSettingsState }) {
  const { telegram, channels } = state.settings;
  const failedAt = channels.telegram.lastFailureAt;
  const message = state.messageFor("telegram");
  return (
    <section aria-label={TELEGRAM_HEADING} className="flex flex-col gap-3 rounded-xl border border-line bg-raised p-5">
      <h2 className="text-[15px] font-semibold">{TELEGRAM_HEADING}</h2>
      <p className="text-sm text-ink-2">{telegram.configured ? TELEGRAM_INTRO : TELEGRAM_NOT_CONFIGURED_NOTICE}</p>
      {failedAt && <p role="status" className="text-sm text-destructive">{telegramFailureNote(formatFailureDate(failedAt))}</p>}
      <TelegramAction state={state} />
      {state.telegramInvite && <TelegramInviteLink invite={state.telegramInvite} />}
      {message && <p role="alert" className="text-sm text-destructive">{message}</p>}
    </section>
  );
}
