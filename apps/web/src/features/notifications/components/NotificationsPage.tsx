"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { AppHeader } from "@/components/shared/AppHeader";
import { Button } from "@/components/ui/button";
import { PROJECTS_PATH } from "@/lib/navigation/projectRoutes";
import { formatFailureDate } from "../formatFailureDate";
import { useNotificationSettings } from "../hooks/useNotificationSettings";
import { NOTIFICATIONS_HEADING, NOTIFICATIONS_INTRO, NOT_CONFIGURED_NOTICE, lastFailureNote } from "../notificationsCopy";
import type { NotificationSettings } from "../types";
import { NotificationAlertsSection } from "./NotificationAlertsSection";
import { NotificationEmailForm } from "./NotificationEmailForm";
import { NotificationChannelGrid } from "./NotificationChannelGrid";
import { NotificationStatus } from "./NotificationStatus";
import { NotificationTelegramSection } from "./NotificationTelegramSection";

const BACK_LABEL = "Voltar aos projetos";

export function NotificationsPage({ initial }: { initial: NotificationSettings }) {
  const state = useNotificationSettings(initial);
  const { settings } = state;
  const statusRef = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    statusRef.current?.focus();
  }, [settings.email, settings.pendingEmail, settings.state]);
  return (
    <div className="flex min-h-dvh flex-col">
      <AppHeader actions={<Button variant="ghost" size="sm" asChild><Link href={PROJECTS_PATH}>{BACK_LABEL}</Link></Button>} />
      <main className="mx-auto flex w-full max-w-[1280px] flex-1 flex-col gap-6 px-4 py-10 sm:px-6">
        <div>
          <h1 className="text-3xl font-semibold tracking-[-0.03em]">{NOTIFICATIONS_HEADING}</h1>
          <p className="mt-3 max-w-xl text-[15px] leading-7 text-ink-2">{NOTIFICATIONS_INTRO}</p>
        </div>
        {!settings.configured && <p role="status" className="rounded-lg border border-state-attention/40 bg-state-attention-wash p-3 text-sm text-state-attention-ink">{NOT_CONFIGURED_NOTICE}</p>}
        {settings.lastFailureAt && <p role="status" className="rounded-lg border border-state-error/40 bg-state-error-wash p-3 text-sm text-state-error-ink">{lastFailureNote(formatFailureDate(settings.lastFailureAt))}</p>}
        <div className="grid items-start gap-6 lg:grid-cols-2">
          <div className="flex min-w-0 flex-col gap-6">
            <NotificationEmailForm state={state} />
            <NotificationStatus state={state} statusRef={statusRef} />
            <NotificationTelegramSection state={state} />
          </div>
          <div className="flex min-w-0 flex-col gap-6">
            <NotificationChannelGrid state={state} />
            <NotificationAlertsSection alerts={settings.alerts} appEnabled={settings.channels.app.enabled} busy={state.busy} message={state.messageFor("alerts")} onChange={(change) => void state.changeAlerts(change)} />
          </div>
        </div>
      </main>
    </div>
  );
}
