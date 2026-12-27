import type { ComprehensionTextGateway } from "../../application/comprehension/comprehensionGateways";
import { ComprehensionRunError } from "../../application/comprehension/comprehensionGateways";
import type { LocalAgentRunner } from "../../application/agents/localAgentRunner";
import { comprehensionFailure } from "./comprehensionFailure";
import { loadComprehensionInstructions } from "../agents/agentInstructions";
import { readingJsonSchema, parseReading } from "../../application/comprehension/contract/readingSchema";
import { compositionJsonSchema } from "../../application/comprehension/contract/compositionSchema";
import { readingPrompt } from "./readingPrompt";
import { compositionPrompt } from "./compositionPrompt";

const TEXT_TIMEOUT_MS = 10 * 60 * 1000;

export class LocalComprehensionTextGateway implements ComprehensionTextGateway {
  constructor(private readonly runner: LocalAgentRunner, private readonly timeoutMs = TEXT_TIMEOUT_MS) {}

  async read(input: Parameters<ComprehensionTextGateway["read"]>[0]) {
    try {
      const result = await this.runner.run({ choice: input.choice, instructions: loadComprehensionInstructions("reading"), prompt: readingPrompt(input.profile, input.files), images: [], outputSchema: readingJsonSchema(), timeoutMs: this.timeoutMs, signal: input.signal });
      const units = parseReading(result.output);
      if (!units) throw new ComprehensionRunError("invalid_output");
      return units;
    } catch (error) { throw comprehensionFailure(error); }
  }

  async compose(input: Parameters<ComprehensionTextGateway["compose"]>[0]) {
    try {
      const result = await this.runner.run({ choice: input.choice, instructions: loadComprehensionInstructions("composing"), prompt: compositionPrompt(input), images: [], outputSchema: compositionJsonSchema(Boolean(input.profile.steps)), timeoutMs: this.timeoutMs, signal: input.signal });
      return result.output;
    } catch (error) { throw comprehensionFailure(error); }
  }
}
