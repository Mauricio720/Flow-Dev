"use client";

import type { UsageLimitsState } from "@/lib/agentAccounts/usageLimitsContract";
import { usageLimitsParts } from "@/lib/agentAccounts/usageLimitsParts";
import { spokenWindow, windowLine } from "@/lib/agentAccounts/usageLimitsText";

export function LimitDetails({ state }: { state: UsageLimitsState | null }) {
  const now = new Date();
  const { note, windows, readAt, failure } = usageLimitsParts(state, now);
  return (
    <div className="space-y-0.5 text-xs leading-5 text-ink-2 tabular-nums [overflow-wrap:anywhere]">
      {note && <p>{note}</p>}
      {windows.length > 0 && (
        <ul>
          {windows.map((window) => (
            <li key={window.label}>
              <span aria-hidden="true">{windowLine(window, now)}</span>
              <span className="sr-only">{spokenWindow(window)}</span>
            </li>
          ))}
        </ul>
      )}
      {readAt && <p className="text-ink-3">{readAt}</p>}
      {failure && <p className="text-clarify-ink">{failure}</p>}
    </div>
  );
}
