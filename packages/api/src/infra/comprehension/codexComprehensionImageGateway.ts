import type { ComprehensionImageGateway } from "../../application/comprehension/comprehensionGateways";
import { ComprehensionRunError } from "../../application/comprehension/comprehensionGateways";
import type { LocalAgentRunner } from "../../application/agents/localAgentRunner";
import { comprehensionFailure } from "./comprehensionFailure";

const IMAGE_TIMEOUT_MS = 4 * 60 * 1000;
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const PNG_SIGNATURE = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]);
const ILLUSTRATION_CHOICE = { provider: "codex" as const, model: "gpt-6.1-sol", effort: "low" as const };
const OUTPUT_SCHEMA = { type: "object", properties: { altText: { type: "string" } }, required: ["altText"], additionalProperties: false };

export class CodexComprehensionImageGateway implements ComprehensionImageGateway {
  readonly choice = ILLUSTRATION_CHOICE;

  constructor(private readonly runner: LocalAgentRunner) {}

  async draw(input: Parameters<ComprehensionImageGateway["draw"]>[0]) {
    try {
      const result = await this.runner.run({ choice: ILLUSTRATION_CHOICE, instructions: "Crie uma ilustração educativa. Não inclua palavras, letras, números ou rótulos na imagem.", prompt: `Objetivo: ${input.purpose}\nCena: ${input.scene}\nA imagem não pode conter texto.`, images: [], outputSchema: OUTPUT_SCHEMA, timeoutMs: IMAGE_TIMEOUT_MS, signal: input.signal });
      return imageResult(result.output);
    } catch (error) { throw comprehensionFailure(error); }
  }
}

function imageResult(output: unknown) {
  if (!output || typeof output !== "object" || typeof (output as { altText?: unknown }).altText !== "string") throw new ComprehensionRunError("invalid_output");
  const result = output as { altText: string; png?: unknown };
  if (result.png === null || result.png === undefined) throw new ComprehensionRunError("image_missing");
  if (!(result.png instanceof Uint8Array) || result.png.length > MAX_IMAGE_BYTES || !hasPngSignature(result.png)) throw new ComprehensionRunError("invalid_output");
  return { altText: result.altText, png: result.png };
}

function hasPngSignature(bytes: Uint8Array) { return PNG_SIGNATURE.every((value, index) => bytes[index] === value); }
