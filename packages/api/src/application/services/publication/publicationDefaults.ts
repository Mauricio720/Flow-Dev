import type { AgentChoice } from "../../terminal/sessionAgentCatalog";
import type { IssueReference } from "../../database/dao/publicationDao";

export const DEFAULT_PUBLICATION_CHOICE: AgentChoice = { agent: "claude", model: "opus", effort: "max" };

export function defaultChoice(latest: AgentChoice | null): AgentChoice {
  return latest ?? DEFAULT_PUBLICATION_CHOICE;
}

export function issueReference(latestCycle: { state: string; partial: boolean } | null): IssueReference {
  return latestCycle?.partial ? "refs" : "closes";
}

export function issueReferenceLabel(reference: IssueReference, issueNumber: number): string {
  return `${reference === "refs" ? "Mantém" : "Fecha"} a Issue #${issueNumber}${reference === "refs" ? " aberta" : ""}`;
}

export function publicationBranch(issueNumber: number): string {
  return `flow/issue-${issueNumber}`;
}
