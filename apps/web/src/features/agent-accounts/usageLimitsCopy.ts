import type { ExtraUsage, UsageWindow } from "@/lib/agentAccounts/usageLimitsContract";
import { dayMonth, formatResetsAt } from "@/lib/agentAccounts/usageLimitsTime";
import { formatPercent, windowSummary } from "@/lib/agentAccounts/usageLimitsText";

export { formatFailure, formatReadAt, formatResetsAt } from "@/lib/agentAccounts/usageLimitsTime";
export { formatPercent, spokenWindow, usageStatusNote } from "@/lib/agentAccounts/usageLimitsText";

export const USAGE_WINDOWS_LABEL = "Janelas de limite";
export const DEFAULT_LOGIN_TITLE = "Login padrão desta máquina";
const EXTRA_USAGE_TITLE = "Uso adicional";
const CREDITS_TITLE = "Créditos";
const SPEND_LIMIT_TITLE = "Limite de gasto";
const DEFAULT_CURRENCY_DECIMALS = 2;
const DECIMAL_BASE = 10;

type ClaudeExtra = Extract<ExtraUsage, { provider: "claude" }>;
type CodexExtra = Extract<ExtraUsage, { provider: "codex" }>;

export function windowLine(window: UsageWindow, now: Date) {
  const reset = formatResetsAt(window.resetsAt, now);
  return reset ? `${windowSummary(window)} · reinicia ${reset}` : windowSummary(window);
}

function moneyText(minorUnits: number, decimals: number) {
  const format = new Intl.NumberFormat("pt-BR", { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
  return format.format(minorUnits / DECIMAL_BASE ** decimals);
}

function claudeAmounts(extra: ClaudeExtra, used: number) {
  const decimals = extra.decimals ?? DEFAULT_CURRENCY_DECIMALS;
  const currency = extra.currency ? ` ${extra.currency}` : "";
  if (extra.monthlyLimit === null) return `${moneyText(used, decimals)}${currency} usados`;
  return `${moneyText(used, decimals)} de ${moneyText(extra.monthlyLimit, decimals)}${currency}`;
}

function claudeExtraLine(extra: ClaudeExtra) {
  if (!extra.enabled) return `${EXTRA_USAGE_TITLE} · desligado`;
  if (extra.usedCredits === null) return `${EXTRA_USAGE_TITLE} · ligado`;
  const percent = extra.utilization === null ? "" : ` (${formatPercent(extra.utilization)})`;
  return `${EXTRA_USAGE_TITLE} · ${claudeAmounts(extra, extra.usedCredits)}${percent} neste mês`;
}

function numberText(value: string) {
  const amount = Number(value);
  return Number.isFinite(amount) ? new Intl.NumberFormat("pt-BR").format(amount) : value;
}

function creditsLine(credits: CodexExtra["credits"]) {
  if (!credits) return null;
  if (credits.unlimited) return `${CREDITS_TITLE} · ilimitado`;
  if (!credits.hasCredits) return `${CREDITS_TITLE} · sem créditos`;
  return credits.balance === null ? null : `${CREDITS_TITLE} · saldo ${numberText(credits.balance)}`;
}

function spendLimitLine(spend: CodexExtra["spendLimit"]) {
  if (!spend) return null;
  const amounts = `${SPEND_LIMIT_TITLE} · ${numberText(spend.used)} de ${numberText(spend.limit)}`;
  return spend.resetsAt ? `${amounts} · reinicia ${dayMonth(new Date(spend.resetsAt))}` : amounts;
}

export function extraUsageLines(extra: ExtraUsage | null) {
  if (!extra) return [];
  if (extra.provider === "claude") return [claudeExtraLine(extra)];
  return [creditsLine(extra.credits), spendLimitLine(extra.spendLimit)].filter((line): line is string => line !== null);
}
