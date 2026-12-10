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
      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-4 py-10 sm:px-6">
        <div>
          <h1 className="text-3xl font-semibold tracking-[-0.03em]">{NOTIFICATIONS_HEADING}</h1>
          <p className="mt-3 max-w-xl text-[15px] leading-7 text-ink-2">{NOTIFICATIONS_INTRO}</p>
        </div>
        {!settings.configured && <p role="status" className="rounded-lg border border-line bg-surface p-3 text-sm text-ink-2">{NOT_CONFIGURED_NOTICE}</p>}
        {settings.lastFailureAt && <p role="status" className="rounded-lg border border-line bg-surface p-3 text-sm text-destructive">{lastFailureNote(formatFailureDate(settings.lastFailureAt))}</p>}
        <NotificationEmailForm state={state} />
        <NotificationStatus state={state} statusRef={statusRef} />
        <NotificationTelegramSection state={state} />
        <NotificationChannelGrid state={state} />
        <NotificationAlertsSection alerts={settings.alerts} appEnabled={settings.channels.app.enabled} busy={state.busy} message={state.messageFor("alerts")} onChange={(change) => void state.changeAlerts(change)} />
      </main>
    </div>
  );
}
