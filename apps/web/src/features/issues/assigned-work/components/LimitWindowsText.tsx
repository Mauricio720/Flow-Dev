import type { UsageWindow } from "@/lib/agentAccounts/usageLimitsContract";
import { spokenWindow, windowSummary } from "@/lib/agentAccounts/usageLimitsText";

export function LimitWindowsText({ windows }: { windows: UsageWindow[] }) {
  return (
    <>
      <span aria-hidden="true">{windows.map(windowSummary).join(" · ")}</span>
      <span className="sr-only">{windows.map(spokenWindow).join("; ")}</span>
    </>
  );
}
