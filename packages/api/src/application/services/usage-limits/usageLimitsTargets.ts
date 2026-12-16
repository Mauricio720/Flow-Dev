import type { AgentAccountHome } from "../../agent-accounts/agentAccountHome";
import type { ToolLocator } from "../../terminal/toolLocator";
import type { UsageLimitsDao } from "../../usage-limits/usageLimitsDao";
import type { UsageProvider } from "../../usage-limits/usageLimitsTypes";

const PROVIDERS: UsageProvider[] = ["claude", "codex"];

export type UsageTarget = { provider: UsageProvider; accountId: string | null; home: string | null };
export type UsageTargetDeps = { limits: Pick<UsageLimitsDao, "listLoggedInAccounts">; home: Pick<AgentAccountHome, "pathOf">; tools: ToolLocator; hostId: string };

export async function resolveUsageTargets(deps: UsageTargetDeps): Promise<UsageTarget[]> {
  const installed = await installedProviders(deps.tools);
  const accounts = await deps.limits.listLoggedInAccounts(deps.hostId);
  const accountTargets = accounts.filter((account) => installed.has(account.provider)).map((account) => ({ provider: account.provider, accountId: account.id, home: deps.home.pathOf({ id: account.id }) }));
  const defaultTargets = PROVIDERS.filter((provider) => installed.has(provider)).map((provider) => ({ provider, accountId: null, home: null }));
  return [...accountTargets, ...defaultTargets];
}

async function installedProviders(tools: ToolLocator) {
  const checks = await Promise.all(PROVIDERS.map(async (provider) => ({ provider, found: await tools.has(provider) })));
  return new Set(checks.filter((check) => check.found).map((check) => check.provider));
}
