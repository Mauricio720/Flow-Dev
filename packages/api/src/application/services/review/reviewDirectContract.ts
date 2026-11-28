import type { ReviewCycleRecord } from "../../database/dao/reviewCycleDao";
import type { ReviewRole } from "./reviewCycleTypes";

export type DirectContractFacts = { issue: { number: number; title: string; url: string; body: string }; criteria: { path: string; version: number; content: string } | null };
export interface ReviewContractSource {
  factsFor(cycle: ReviewCycleRecord): Promise<DirectContractFacts | null>;
}

const SECTION_SEPARATOR = "\n\n";
const TASKS_BASIS = "tasks";

export function renderDirectContract(facts: DirectContractFacts): string {
  const issue = `Issue #${facts.issue.number} — ${facts.issue.title}\n${facts.issue.url}${SECTION_SEPARATOR}${facts.issue.body}`;
  if (!facts.criteria) return issue;
  const criteria = `Critérios aprovados (${facts.criteria.path}, versão ${facts.criteria.version}):${SECTION_SEPARATOR}${facts.criteria.content}`;
  return [issue, criteria].join(SECTION_SEPARATOR);
}

export async function withDirectContract(input: { contracts?: ReviewContractSource; cycle: ReviewCycleRecord; role: ReviewRole; content: string }): Promise<string> {
  if (input.role !== "review" || input.cycle.basis === TASKS_BASIS || !input.contracts) return input.content;
  const facts = await input.contracts.factsFor(input.cycle);
  return facts ? [input.content, renderDirectContract(facts)].join(SECTION_SEPARATOR) : input.content;
}
