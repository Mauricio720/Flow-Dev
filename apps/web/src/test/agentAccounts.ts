import type { AgentAccount } from "@/features/agent-accounts/types";
import type { ReadUsageLimits } from "@/lib/agentAccounts/usageLimitsContract";

const ACCOUNT_ROOT = "/home/ana/.local/state/flow-dev/agent-accounts";

export function accountOf(id: string, changes: Partial<AgentAccount> = {}): AgentAccount {
  const provider = changes.provider ?? "claude";
  const home = `${ACCOUNT_ROOT}/${id}`;
  const loginCommand = provider === "claude" ? `CLAUDE_CONFIG_DIR='${home}' claude auth login` : `CODEX_HOME='${home}' codex login`;
  return { id, provider, label: id, status: "pending_login", identity: null, plan: null, checkedAt: null, version: 1, loginCommand, ...changes };
}

export const FIVE_HOUR_WINDOW = { label: "Janela de 5 h", usedPercent: 14, resetsAt: "2026-12-16T21:49:00.000Z", minutes: 300 };
export const WEEK_WINDOW = { label: "Semana", usedPercent: 18, resetsAt: "2026-12-22T13:59:00.000Z", minutes: 10_080 };
export const LIMITS_NOW = new Date("2026-12-16T19:02:00.000Z");

export function readLimitsOf(changes: Partial<ReadUsageLimits> = {}): ReadUsageLimits {
  const limits = { available: true as const, windows: [FIVE_HOUR_WINDOW, WEEK_WINDOW], extra: null };
  return { state: "read", limits, readAt: "2026-12-16T19:02:00.000Z", failedAt: null, failure: null, ...changes };
}

function shownText(item: Element) {
  const shown = [...item.querySelectorAll("[aria-hidden] span")].filter((part) => part.children.length === 0);
  return shown.map((part) => part.textContent).join(" · ");
}

export function shownLimits(container: Element) {
  return [...container.querySelectorAll("li[data-level]")].map(shownText);
}
