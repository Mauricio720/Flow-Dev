import type { UsageLimitsState } from "./usageLimitsContract";
import { READING_LIMITS_NOTE, usageStatusNote } from "./usageLimitsText";
import { formatFailure, formatReadAt } from "./usageLimitsTime";

export function usageLimitsParts(state: UsageLimitsState | null, now: Date) {
  if (!state) return { note: READING_LIMITS_NOTE, windows: [], readAt: null, failure: null };
  return {
    note: usageStatusNote(state),
    windows: state.state === "read" && state.limits.available ? state.limits.windows : [],
    readAt: state.state === "read" ? formatReadAt(state.readAt, now) : null,
    failure: state.state === "read" || state.state === "pending" ? formatFailure(state, now) : null,
  };
}
