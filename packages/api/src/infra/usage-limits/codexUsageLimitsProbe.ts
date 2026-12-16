import { mapCodexRateLimits } from "../../application/services/usage-limits/codexRateLimitsMapper";
import type { UsageLimitsProbe } from "../../application/usage-limits/usageLimitsProbe";
import type { UsageLimitsView, UsageProvider } from "../../application/usage-limits/usageLimitsTypes";
import type { ToolLocator } from "../../application/terminal/toolLocator";
import { CodexProcess } from "../terminal/codex/codexProcess";
import { CodexRpcClient } from "../terminal/codex/codexRpcClient";
import { CODEX_INITIALIZE_REQUEST } from "../terminal/codex/codexSessionStart";
import { realProbeTimer, withProbeTimeout, type ProbeTimer } from "./probeTimeout";

const RATE_LIMITS_METHOD = "account/rateLimits/read";

export type CodexProbeDeps = { tools: ToolLocator & { locate(binary: string): Promise<string | null> }; env: NodeJS.ProcessEnv; timer?: ProbeTimer };

export class CodexUsageLimitsProbe implements UsageLimitsProbe {
  constructor(private readonly deps: CodexProbeDeps) {}

  async read(input: { provider: UsageProvider; home: string | null }): Promise<UsageLimitsView> {
    const process = new CodexProcess(this.deps.tools, this.deps.env);
    const child = await process.start(input.home ? { credentialHome: input.home } : {});
    const rpc = new CodexRpcClient(child);
    try {
      return mapCodexRateLimits(await withProbeTimeout(requestRateLimits(rpc), this.deps.timer ?? realProbeTimer));
    } finally {
      rpc.close();
      await process.terminate(child);
    }
  }
}

async function requestRateLimits(rpc: CodexRpcClient) {
  await rpc.request("initialize", CODEX_INITIALIZE_REQUEST);
  rpc.notify("initialized");
  return rpc.request<unknown>(RATE_LIMITS_METHOD, {});
}
