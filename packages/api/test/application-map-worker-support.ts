import type { AgentRun, LocalAgentRunner } from "../src/application/agents/localAgentRunner";

export class MapProviderRunner implements LocalAgentRunner {
  readonly requests: AgentRun[] = [];
  constructor(private readonly output: unknown) {}
  async run(request: AgentRun) { this.requests.push(request); return { output: this.output, durationMs: 12, exitCode: 0 }; }
}
