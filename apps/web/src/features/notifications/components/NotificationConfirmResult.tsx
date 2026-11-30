"use client";

import Link from "next/link";
import { useState } from "react";
import { AppHeader } from "@/components/shared/AppHeader";
import { Button } from "@/components/ui/button";
import { NOTIFICATIONS_PATH } from "@/lib/navigation/notificationRoutes";
import { requestResendConfirmation } from "../notificationsClient";
import { useNotificationSessionExpiry } from "../hooks/useNotificationSessionExpiry";
import { BACK_TO_NOTIFICATIONS_LABEL, CONFIRMED_HEADING, INVALID_LINK_HEADING, RESEND_LINK_LABEL, confirmationSentNote, confirmedNote } from "../notificationsCopy";

type Props = { confirmedEmail: string | null; valid: boolean };

function useResend() {
  const leave = useNotificationSessionExpiry();
  const [note, setNote] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  async function resend() {
    const outcome = await requestResendConfirmation();
    if (outcome.kind === "unauthorized") return leave();
    if (outcome.kind === "failed") return setProblem(outcome.message);
    setProblem(null);
    setNote(confirmationSentNote(outcome.settings.pendingEmail ?? ""));
  }
  return { note, problem, resend };
}

export function NotificationConfirmResult({ confirmedEmail, valid }: Props) {
  const request = useResend();
  return (
    <div className="flex min-h-dvh flex-col">
      <AppHeader />
      <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-4 px-4 py-10 sm:px-6">
        <h1 role="status" className="text-3xl font-semibold tracking-[-0.03em]">{valid ? CONFIRMED_HEADING : INVALID_LINK_HEADING}</h1>
        {valid && confirmedEmail && <p className="text-[15px] text-ink-2">{confirmedNote(confirmedEmail)}</p>}
        {!valid && <div><Button type="button" onClick={() => void request.resend()}>{RESEND_LINK_LABEL}</Button></div>}
        {request.note && <p role="status" className="text-sm text-ink-2">{request.note}</p>}
        {request.problem && <p role="alert" className="text-sm text-destructive">{request.problem}</p>}
        <div><Button variant="ghost" size="sm" asChild><Link href={NOTIFICATIONS_PATH}>{BACK_TO_NOTIFICATIONS_LABEL}</Link></Button></div>
      </main>
    </div>
  );
}
