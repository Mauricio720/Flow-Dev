import type { AgentChoice } from "../../terminal/sessionAgentCatalog";

export const FIX_TYPES = ["frontend", "backend", "docs", "test", "infra", "refactor", "chore", "bugfix"] as const;
export type FixType = (typeof FIX_TYPES)[number];
export const WHOLE_REPORT_LABEL = "(padrão)";
export type FixChoices = { default: AgentChoice; byType: { type: FixType; choice: AgentChoice }[] };
type StoredFixLabel = { label: string; agent: AgentChoice["agent"]; model: string; effort: string; chosen: boolean };
type PreviousCycle = { executor?: AgentChoice };
const DEFAULT_CHOICE: AgentChoice = { agent: "claude", model: "opus", effort: "max" };

export function resolveBatchChoice(input: { label: string; fixes: FixChoices }): AgentChoice {
  if (input.label === WHOLE_REPORT_LABEL) return input.fixes.default;
  return input.fixes.byType.find(({ type }) => type === input.label)?.choice ?? input.fixes.default;
}

export function fixDefaults(input: { lastCycle: PreviousCycle | null; labels?: StoredFixLabel[] }): FixChoices {
  const byType = FIX_TYPES.flatMap((type) => {
    const row = (input.labels ?? []).find((label) => label.chosen && label.label === type);
    return row ? [{ type, choice: { agent: row.agent, model: row.model, effort: row.effort } }] : [];
  });
  return { default: input.lastCycle?.executor ?? DEFAULT_CHOICE, byType };
}
