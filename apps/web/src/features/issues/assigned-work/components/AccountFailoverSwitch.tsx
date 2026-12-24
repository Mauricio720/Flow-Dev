"use client";

import type { AccountFailoverState } from "../hooks/useAccountFailover";
import { FAILOVER_HINT, FAILOVER_LABEL, FAILOVER_OFF_TEXT, FAILOVER_ON_TEXT, failoverSwitchId } from "../workAccountsCopy";

export function AccountFailoverSwitch({ taskId, failover }: { taskId: string; failover: AccountFailoverState }) {
  const { state, enabled, saving, message, change } = failover;
  if (!state) return null;
  const id = failoverSwitchId(taskId);
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-3">
        <label htmlFor={id} className="text-sm font-medium">{FAILOVER_LABEL}</label>
        <span className="flex items-center gap-2 text-sm text-ink-2">
          <span>{enabled ? FAILOVER_ON_TEXT : FAILOVER_OFF_TEXT}</span>
          <input id={id} type="checkbox" role="switch" aria-checked={enabled} checked={enabled} disabled={!state.canEdit || saving} onChange={(event) => void change(event.target.checked)} className="size-5 accent-primary" />
        </span>
      </div>
      <p className="text-sm leading-6 text-ink-2">{FAILOVER_HINT}</p>
      {message && <p role="alert" className="text-sm text-destructive">{message}</p>}
    </div>
  );
}
