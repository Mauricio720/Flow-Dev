"use client";

import { Button } from "@/components/ui/button";
import { useBrowserNotificationPermission } from "../hooks/useBrowserNotificationPermission";
import { ALERTS_APP_OFF_REASON, ALERTS_HEADING, ALERT_SWITCH_LABELS, ALLOW_NOTIFICATIONS_LABEL, BROWSER_PERMISSION_NOTES } from "../notificationsCopy";

type AlertName = keyof typeof ALERT_SWITCH_LABELS;

const ALERT_NAMES = Object.keys(ALERT_SWITCH_LABELS) as AlertName[];

type Props = {
  alerts: Record<AlertName, boolean>;
  appEnabled: boolean;
  busy: boolean;
  message: string | null;
  onChange: (change: Partial<Record<AlertName, boolean>>) => void;
};

function PermissionStatus() {
  const { permission, request } = useBrowserNotificationPermission();
  if (permission === null) return null;
  if (permission === "default") return <div><Button type="button" variant="secondary" size="sm" onClick={() => void request()}>{ALLOW_NOTIFICATIONS_LABEL}</Button></div>;
  return <p aria-live="polite" className="text-sm text-ink-2">{BROWSER_PERMISSION_NOTES[permission]}</p>;
}

export function NotificationAlertsSection({ alerts, appEnabled, busy, message, onChange }: Props) {
  return (
    <section aria-label={ALERTS_HEADING} className="flex flex-col gap-3 rounded-xl border border-line bg-raised p-5">
      <h2 className="text-[15px] font-semibold">{ALERTS_HEADING}</h2>
      <div className="flex flex-col divide-y divide-line">
        {ALERT_NAMES.map((name) => (
          <label key={name} className="flex items-center justify-between gap-3 py-2 text-[15px]">
            {ALERT_SWITCH_LABELS[name]}
            <input type="checkbox" role="switch" checked={alerts[name]} disabled={busy || !appEnabled} onChange={(event) => onChange({ [name]: event.target.checked })} className="size-5 accent-primary" />
          </label>
        ))}
      </div>
      {!appEnabled && <p className="text-xs text-ink-3">{ALERTS_APP_OFF_REASON}</p>}
      <PermissionStatus />
      {message && <p role="alert" className="text-sm text-destructive">{message}</p>}
    </section>
  );
}
