const ATTENTION_FROM_PERCENT = 70;
const CRITICAL_FROM_PERCENT = 90;

export type UsageLimitLevel = "normal" | "attention" | "critical";

export const LIMIT_LEVEL_LABEL: Record<UsageLimitLevel, string | null> = { normal: null, attention: "Atenção", critical: "Crítico" };

export function usageLimitLevel(shownPercent: number): UsageLimitLevel {
  if (shownPercent >= CRITICAL_FROM_PERCENT) return "critical";
  return shownPercent >= ATTENTION_FROM_PERCENT ? "attention" : "normal";
}
