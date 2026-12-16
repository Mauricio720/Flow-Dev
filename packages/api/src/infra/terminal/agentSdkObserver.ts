import type { SDKMessage } from "@anthropic-ai/claude-agent-sdk";
import type { RuntimeHandlers } from "../../application/terminal/agentSessionRuntime";
import { AgentInfoReporter } from "./agentSdkInfoReporter";
import { resultTokenTotals } from "./agentSdkMessages";

export class AgentSdkObserver {
  private readonly info: AgentInfoReporter;

  constructor(private readonly handlers: () => RuntimeHandlers) {
    this.info = new AgentInfoReporter((info) => this.handlers().onAgentInfo?.(info));
  }

  observe(message: SDKMessage) {
    this.info.observe(message);
    const totals = resultTokenTotals(message);
    if (totals) this.handlers().onTokenUsage?.(totals);
  }
}
