"use client";

import type { ReadUsageLimits, UsageLimitsState } from "@/lib/agentAccounts/usageLimitsContract";
import { USAGE_WINDOWS_LABEL, extraUsageLines, formatFailure, formatReadAt, spokenWindow, usageStatusNote, windowLine } from "../usageLimitsCopy";

function ReadLimits({ state, now }: { state: ReadUsageLimits; now: Date }) {
  const { limits } = state;
  return (
    <>
      {limits.available && (
        <ul aria-label={USAGE_WINDOWS_LABEL}>
          {limits.windows.map((window) => (
            <li key={window.label} aria-label={spokenWindow(window)}>
              <span aria-hidden="true">{windowLine(window, now)}</span>
              <span className="sr-only">{spokenWindow(window)}</span>
            </li>
          ))}
        </ul>
      )}
      {limits.available && extraUsageLines(limits.extra).map((line) => <p key={line}>{line}</p>)}
      <p className="text-xs text-ink-3">{formatReadAt(state.readAt, now)}</p>
    </>
  );
}

export function UsageLimitsPanel({ state }: { state: UsageLimitsState }) {
  const now = new Date();
  const note = usageStatusNote(state);
  const failure = state.state === "read" || state.state === "pending" ? formatFailure(state, now) : null;
  return (
    <div className="space-y-1 text-sm text-ink-2 [overflow-wrap:anywhere]">
      {note && <p>{note}</p>}
      {state.state === "read" && <ReadLimits state={state} now={now} />}
      {failure && <p className="text-clarify-ink">{failure}</p>}
    </div>
  );
}
