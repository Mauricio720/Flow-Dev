import { query, type Options, type Query } from "@anthropic-ai/claude-agent-sdk";
import { mapClaudeUsage } from "../../application/services/usage-limits/claudeUsageMapper";
import { unrecognizedFormat } from "../../application/services/usage-limits/usageRawValues";
import { UsageLimitsReadError, type UsageLimitsProbe } from "../../application/usage-limits/usageLimitsProbe";
import type { UsageLimitsView, UsageProvider } from "../../application/usage-limits/usageLimitsTypes";
import { terminalEnvironment } from "../terminal/terminalEnvironment";
import { UserMessageQueue } from "../terminal/agentSdkMessageStream";
import { realProbeTimer, withProbeTimeout, type ProbeTimer } from "./probeTimeout";

const CONFIG_DIRECTORY_VARIABLE = "CLAUDE_CONFIG_DIR";
const MISSING_CLI_MESSAGE = "Claude Code não encontrado nesta máquina";

export type ClaudeProbeDeps = { locate: () => Promise<string | null>; env: NodeJS.ProcessEnv; query?: typeof query; timer?: ProbeTimer };

export class ClaudeUsageLimitsProbe implements UsageLimitsProbe {
  constructor(private readonly deps: ClaudeProbeDeps) {}

  async read(input: { provider: UsageProvider; home: string | null }): Promise<UsageLimitsView> {
    const claudePath = await this.deps.locate();
    if (!claudePath) throw new UsageLimitsReadError(MISSING_CLI_MESSAGE);
    const session = (this.deps.query ?? query)({ prompt: new UserMessageQueue(), options: usageOptions({ claudePath, env: this.deps.env, home: input.home }) });
    try {
      return mapClaudeUsage(await withProbeTimeout(readUsage(session), this.deps.timer ?? realProbeTimer));
    } finally {
      session.close();
    }
  }
}

function readUsage(session: Query) {
  if (typeof session.usage_EXPERIMENTAL_MAY_CHANGE_DO_NOT_RELY_ON_THIS_API_YET !== "function") return Promise.reject(unrecognizedFormat());
  return session.usage_EXPERIMENTAL_MAY_CHANGE_DO_NOT_RELY_ON_THIS_API_YET({ skipBehaviors: true });
}

function usageOptions(input: { claudePath: string; env: NodeJS.ProcessEnv; home: string | null }): Options {
  const env = terminalEnvironment(input.env);
  if (input.home) env[CONFIG_DIRECTORY_VARIABLE] = input.home;
  return { pathToClaudeCodeExecutable: input.claudePath, env, persistSession: false, settingSources: [], tools: [] };
}
