"use client";

import { GENERAL_SWITCH_LABEL, GROUP_SWITCH_LABELS, SWITCHES_LABEL } from "../notificationsCopy";
import type { NotificationSettingsState } from "../hooks/useNotificationSettings";
import type { NotificationGroup } from "../types";

const GROUPS = Object.keys(GROUP_SWITCH_LABELS) as NotificationGroup[];

type SwitchProps = { label: string; checked: boolean; disabled: boolean; onChange: (checked: boolean) => void };

function Switch({ label, checked, disabled, onChange }: SwitchProps) {
  return (
    <label className="flex items-center justify-between gap-4 py-2 text-[15px]">
      <span>{label}</span>
      <input type="checkbox" role="switch" checked={checked} disabled={disabled} onChange={(event) => onChange(event.target.checked)} className="size-5 accent-primary" />
    </label>
  );
}

export function NotificationSwitches({ state }: { state: NotificationSettingsState }) {
  const { settings, busy } = state;
  if (!settings.email) return null;
  return (
    <section aria-label={SWITCHES_LABEL} className="flex flex-col divide-y divide-line rounded-xl border border-line bg-raised px-5 py-2">
      <Switch label={GENERAL_SWITCH_LABEL} checked={settings.enabled} disabled={busy} onChange={(enabled) => void state.change({ enabled })} />
      {GROUPS.map((group) => <Switch key={group} label={GROUP_SWITCH_LABELS[group]} checked={settings.groups[group]} disabled={busy || !settings.enabled} onChange={(checked) => void state.change({ groups: { [group]: checked } })} />)}
    </section>
  );
}
