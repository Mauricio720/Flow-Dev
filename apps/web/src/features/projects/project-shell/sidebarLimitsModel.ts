import { PROVIDER_LABEL } from "@/lib/agentAccounts/accountLabels";
import type { UsageLimitsState } from "@/lib/agentAccounts/usageLimitsContract";
import type { SidebarLimitsState } from "./hooks/useSidebarLimits";

export const SIDEBAR_LIMITS_HEADING = "Limites de uso";
export const SIDEBAR_ACCOUNTS_LABEL = "Limites por conta";
export const SIDEBAR_LIMITS_FAILED = "Não foi possível ler os limites agora.";
export const MANAGE_ACCOUNTS_LABEL = "Ver Contas de IA";
const DEFAULT_LOGIN_LABEL = "Login padrão";
const PROVIDERS = ["claude", "codex"] as const;

export type SidebarLimit = { id: string; provider: keyof typeof PROVIDER_LABEL; name: string; state: UsageLimitsState | null };

function defaultLogins({ limits }: SidebarLimitsState): SidebarLimit[] {
  return PROVIDERS.map((provider) => ({ id: provider, provider, name: `${PROVIDER_LABEL[provider]} · ${DEFAULT_LOGIN_LABEL}`, state: limits?.defaultLogin[provider] ?? null }));
}

function ownAccounts({ limits, accounts }: SidebarLimitsState): SidebarLimit[] {
  return (limits?.accounts ?? []).flatMap((item) => {
    const account = accounts.find((candidate) => candidate.id === item.accountId);
    return account ? [{ id: account.id, provider: account.provider, name: `${PROVIDER_LABEL[account.provider]} · ${account.label}`, state: item }] : [];
  });
}

export function sidebarLimits(state: SidebarLimitsState) {
  return [...defaultLogins(state), ...ownAccounts(state)];
}
