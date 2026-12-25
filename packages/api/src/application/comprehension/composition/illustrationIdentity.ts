import { createHash } from "node:crypto";
import type { AgentChoice } from "../../agents/agentTypes";

export const ILLUSTRATION_CHOICE = { provider: "codex" as const, model: "gpt-6.1-sol", effort: "low" as const };

export function illustrationIdentity(input: { sourceHash: string; purpose: string; scene: string; generator: string }) {
  return createHash("sha256").update(JSON.stringify([input.sourceHash, input.purpose, input.scene, input.generator])).digest("hex");
}

export function moduleIdentity(sourceHash: string, module: { purpose: string; scene: string }, choice: AgentChoice = ILLUSTRATION_CHOICE) {
  return illustrationIdentity({ sourceHash, purpose: module.purpose, scene: module.scene, generator: `${choice.provider}:${choice.model}` });
}
