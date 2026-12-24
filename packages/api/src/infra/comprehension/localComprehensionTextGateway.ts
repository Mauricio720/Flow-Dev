import type { ComprehensionTextGateway } from "../../application/comprehension/comprehensionGateways";
import { ComprehensionRunError } from "../../application/comprehension/comprehensionGateways";
import type { LocalAgentRunner } from "../../application/agents/localAgentRunner";
import { loadInstructions } from "../agents/agentInstructions";
import { experienceJsonSchema, parseExperienceContent } from "../../application/comprehension/experienceSchema";
import { comprehensionPrompt } from "./comprehensionPrompt";
import { comprehensionFailure } from "./comprehensionFailure";

const TEXT_TIMEOUT_MS = 10 * 60 * 1000;

export class LocalComprehensionTextGateway implements ComprehensionTextGateway {
  constructor(private readonly runner: LocalAgentRunner, private readonly timeoutMs = TEXT_TIMEOUT_MS) {}

  async generate(input: Parameters<ComprehensionTextGateway["generate"]>[0]) {
    try {
      const result = await this.runner.run({ choice: input.choice, instructions: loadInstructions("skill_human"), prompt: comprehensionPrompt(input.profile, input.files), images: [], outputSchema: experienceJsonSchema(), timeoutMs: this.timeoutMs, signal: input.signal });
      const content = parseExperienceContent(result.output);
      if (!content) throw new ComprehensionRunError("invalid_output");
      return content;
    } catch (error) { throw comprehensionFailure(error); }
  }
}
