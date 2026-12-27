import type { UsageLimitsState, UsageWindow } from "./usageLimitsContract";
import { LIMIT_LEVEL_LABEL, usageLimitLevel } from "./usageLimitLevel";
import { formatSpokenResetsAt } from "./usageLimitsTime";

export const NEEDS_LOGIN_NOTE = "Faça login para ver os limites";
export const CODEX_NOT_INSTALLED_NOTE = "Codex não encontrado nesta máquina";
export const NO_SUBSCRIPTION_LIMITS_NOTE = "Este login não tem limites de assinatura";
export const READING_LIMITS_NOTE = "Lendo os limites…";
const MIN_PERCENT = 0;
const MAX_PERCENT = 100;

export function shownPercent(value: number) {
  return Math.floor(Math.min(MAX_PERCENT, Math.max(MIN_PERCENT, value)));
}

export function formatPercent(value: number) {
  return `${shownPercent(value)}%`;
}

export function spokenWindow(window: UsageWindow) {
  const level = LIMIT_LEVEL_LABEL[usageLimitLevel(shownPercent(window.usedPercent))];
  const reset = formatSpokenResetsAt(window.resetsAt);
  const usage = `${window.label}, ${formatPercent(window.usedPercent)} usado`;
  return [usage, level?.toLowerCase(), reset && `reinicia ${reset}`].filter(Boolean).join(", ");
}

export function usageStatusNote(state: UsageLimitsState) {
  if (state.state === "needs_login") return NEEDS_LOGIN_NOTE;
  if (state.state === "not_installed") return CODEX_NOT_INSTALLED_NOTE;
  if (state.state === "pending") return state.failedAt ? null : READING_LIMITS_NOTE;
  return state.limits.available ? null : NO_SUBSCRIPTION_LIMITS_NOTE;
}
