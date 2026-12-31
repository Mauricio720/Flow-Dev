import type { AgentChoice } from "../../application/agents/agentTypes";
import type { LocalAgentRunner } from "../../application/agents/localAgentRunner";
import type { MapChatClaim } from "../../application/database/dao/mapChatWorkerDao";
import type { MapPromptDao } from "../../application/database/dao/mapPromptDao";
import { buildMapPrompt } from "./mapPrompt";
import { mapAgentJsonSchema, parseMapAgentOutput } from "./mapOutputSchema";
import { loadInstructions } from "../agents/agentInstructions";
import { mapAgentFailure } from "./mapAgentFailure";

const MAP_TIMEOUT_MS = 5 * 60 * 1000;

export class LocalMapAgentGateway {
  constructor(private readonly prompts: MapPromptDao, private readonly runner: LocalAgentRunner) {}

  async run(claim: MapChatClaim, choice: AgentChoice, signal: AbortSignal) {
    try {
      const data = await this.prompts.read(claim.projectId, claim.userId, claim.requestId);
      if (!data) throw new Error("invalid_output");
      const prompt = buildMapPrompt({ ...data, references: [] });
      const result = await this.runner.run({ choice, instructions: loadInstructions("system_design"), prompt: prompt.prompt, images: [], outputSchema: mapAgentJsonSchema(), timeoutMs: MAP_TIMEOUT_MS, signal });
      const output = parseMapAgentOutput(result.output);
      if (!output) throw new Error("invalid_output");
      return { output, references: prompt.references, durationMs: result.durationMs, contextBytes: Buffer.byteLength(prompt.prompt) };
    } catch (error) { throw mapAgentFailure(error); }
  }
}
