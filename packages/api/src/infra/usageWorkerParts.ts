import type { AgentAccountHome } from "../application/agent-accounts/agentAccountHome";
import type { SessionLog } from "../application/services/terminal/sessionLog";
import { UsageLimitsRefresher } from "../application/services/usage-limits/usageLimitsRefresher";
import { DISABLED_USAGE_LIMITS_STEP, UsageLimitsStep } from "../application/services/usage-limits/usageLimitsStep";
import type { UsageLimitsProbe } from "../application/usage-limits/usageLimitsProbe";
import type { UsageProvider } from "../application/usage-limits/usageLimitsTypes";
import type { Database } from "./database/client";
import { DrizzleUsageLimitsDao } from "./database/dao/usage-limits/drizzleUsageLimitsDao";
import { SessionTokenUsage } from "../application/services/terminal/sessionTokenUsage";
import { DrizzleSessionTokenDao } from "./database/dao/terminal/drizzleSessionTokenDao";
import { PathToolLocator } from "./terminal/pathToolLocator";
import { ClaudeUsageLimitsProbe } from "./usage-limits/claudeUsageLimitsProbe";
import { CodexUsageLimitsProbe } from "./usage-limits/codexUsageLimitsProbe";

const TEST_ENVIRONMENT = "test";

export type UsageWorkerInput = { database: Database; env: NodeJS.ProcessEnv; hostId: string; home: AgentAccountHome; now: () => Date; log: SessionLog; probes?: Record<UsageProvider, UsageLimitsProbe> };

export function buildUsageWorkerParts(input: UsageWorkerInput) {
  return { usageLimits: buildUsageLimitsStep(input), tokens: new SessionTokenUsage({ tokens: new DrizzleSessionTokenDao(input.database), now: input.now, log: input.log }) };
}

function buildUsageLimitsStep(input: UsageWorkerInput) {
  if (input.env.NODE_ENV === TEST_ENVIRONMENT && !input.probes) return DISABLED_USAGE_LIMITS_STEP;
  const tools = new PathToolLocator(input.env);
  const probes = input.probes ?? { claude: new ClaudeUsageLimitsProbe({ locate: () => tools.locate("claude"), env: input.env }), codex: new CodexUsageLimitsProbe({ tools, env: input.env }) };
  return new UsageLimitsStep(new UsageLimitsRefresher({ limits: new DrizzleUsageLimitsDao(input.database), home: input.home, tools, hostId: input.hostId, probes, now: input.now, log: input.log }));
}
