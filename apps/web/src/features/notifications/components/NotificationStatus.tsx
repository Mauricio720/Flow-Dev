"use client";

import { Button } from "@/components/ui/button";
import { CONFIRMED_HEADING, GENERAL_OFF_NOTE, PENDING_FAILURE_NOTE, PENDING_HEADING, RESEND_LINK_LABEL, confirmationSentNote, confirmedNote, keepsSendingNote } from "../notificationsCopy";
import type { NotificationSettingsState } from "../hooks/useNotificationSettings";
import type { RefObject } from "react";

export function NotificationStatus({ state, statusRef }: { state: NotificationSettingsState; statusRef: RefObject<HTMLParagraphElement | null> }) {
  const { settings, busy } = state;
  if (settings.state === "none") return null;
  const pending = settings.state === "pending";
  return (
    <section aria-label={pending ? PENDING_HEADING : CONFIRMED_HEADING} className="flex flex-col gap-2 rounded-xl border border-line bg-raised p-5">
      <h2 className="text-[15px] font-semibold">{pending ? PENDING_HEADING : CONFIRMED_HEADING}</h2>
      <p ref={statusRef} tabIndex={-1} role="status" className="text-sm text-ink-2">{pending ? settings.lastFailureAt ? PENDING_FAILURE_NOTE : confirmationSentNote(settings.pendingEmail ?? "") : settings.enabled ? confirmedNote(settings.email ?? "") : GENERAL_OFF_NOTE}</p>
      {pending && settings.email && <p className="text-sm text-ink-2">{keepsSendingNote(settings.email)}</p>}
      {pending && <div><Button type="button" variant="secondary" size="sm" disabled={busy || !settings.configured} onClick={() => void state.resend()}>{RESEND_LINK_LABEL}</Button></div>}
    </section>
  );
}
