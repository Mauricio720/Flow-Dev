import type { StageTabState } from "./stageTabs";

export type StateTone = { row: string; badge: string; headline: string; label: string; count: string };

export const STATE_TONE: Record<StageTabState, StateTone> = {
  current: { row: "border-line", badge: "border-project/40 bg-project-wash text-project-ink", headline: "text-ink", label: "text-project-ink", count: "bg-project-wash text-project-ink" },
  yours: { row: "border-clarify/60", badge: "border-clarify/50 bg-clarify-wash text-clarify-ink", headline: "text-clarify-ink", label: "text-clarify-ink", count: "bg-clarify-wash text-clarify-ink" },
  failed: { row: "border-state-error/50", badge: "border-state-error/50 bg-state-error-wash text-state-error-ink", headline: "text-destructive", label: "text-destructive", count: "bg-state-error-wash text-state-error-ink" },
  done: { row: "border-line", badge: "border-state-ok/50 bg-state-ok-wash text-state-ok-ink", headline: "text-ink", label: "text-state-ok-ink", count: "bg-state-ok-wash text-state-ok-ink" },
  pending: { row: "border-line", badge: "border-dashed border-ink-3 text-ink-2", headline: "text-ink-2", label: "text-ink-3", count: "bg-ink/5 text-ink-2" },
};
