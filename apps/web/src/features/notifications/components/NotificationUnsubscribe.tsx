"use client";

import { useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { NOTIFICATIONS_PATH } from "@/lib/navigation/notificationRoutes";
import { requestUnsubscribe } from "../notificationsClient";
import { GENERIC_FAILURE_MESSAGE, INVALID_LINK_HEADING, UNSUBSCRIBED_HEADING, UNSUBSCRIBED_NOTE, UNSUBSCRIBE_LABEL, UNSUBSCRIBE_QUESTION } from "../notificationsCopy";

type Phase = "asking" | "done" | "invalid" | "failed";

export function NotificationUnsubscribe({ token }: { token: string | null }) {
  const [phase, setPhase] = useState<Phase>(token ? "asking" : "invalid");
  const [busy, setBusy] = useState(false);
  async function confirm() {
    if (!token || busy) return;
    setBusy(true);
    const outcome = await requestUnsubscribe(token);
    setBusy(false);
    if (outcome.kind === "done") return setPhase("done");
    setPhase(outcome.kind === "failed" && outcome.reason === "invalid_link" ? "invalid" : "failed");
  }
  return (
    <div className="flex min-h-dvh flex-col">
      <main className="mx-auto flex w-full max-w-xl flex-1 flex-col justify-center gap-4 px-4 py-10 sm:px-6">
        {phase === "done" && <><h1 role="status" className="text-3xl font-semibold tracking-[-0.03em]">{UNSUBSCRIBED_HEADING}</h1><p className="text-[15px] text-ink-2">{UNSUBSCRIBED_NOTE}</p><Button variant="secondary" asChild><Link href={NOTIFICATIONS_PATH}>Ir para Notificações</Link></Button></>}
        {phase === "invalid" && <h1 role="status" className="text-3xl font-semibold tracking-[-0.03em]">{INVALID_LINK_HEADING}</h1>}
        {(phase === "asking" || phase === "failed") && <h1 className="text-3xl font-semibold tracking-[-0.03em]">{UNSUBSCRIBE_QUESTION}</h1>}
        {(phase === "asking" || phase === "failed") && <div><Button type="button" disabled={busy} onClick={() => void confirm()}>{UNSUBSCRIBE_LABEL}</Button></div>}
        {phase === "failed" && <p role="alert" className="text-sm text-destructive">{GENERIC_FAILURE_MESSAGE}</p>}
      </main>
    </div>
  );
}
