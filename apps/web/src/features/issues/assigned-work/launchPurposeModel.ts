import type { AgentChoice, AgentOption, LaunchPurpose, OpenPurpose, PreviewPurpose, ReviewerChoice } from "./terminalContract";

export const DEFAULT_CHOICE: AgentChoice = { agent: "claude", model: "opus", effort: "medium" };
export const ROUTE_PURPOSE: LaunchPurpose = { kind: "route" };
export const SAME_REVIEWER: ReviewerChoice = { mode: "same" };

export type PurposeKey = { kind: LaunchPurpose["kind"]; planItemId: string | null; specId: string | null; force: boolean; continuing: boolean; choice: AgentChoice | null };

export function purposeKeyOf(purpose: LaunchPurpose, specId: string | null, choice: AgentChoice | null = null): PurposeKey {
  const planItemId = purpose.kind === "plan_item" ? purpose.planItemId : null;
  const planItem = purpose.kind === "plan_item" ? purpose : null;
  return { kind: purpose.kind, planItemId, specId, force: planItem?.force === true, continuing: planItem?.continuing === true, choice: purpose.kind === "route" ? choice : null };
}

export function defaultSpecId(purpose: LaunchPurpose): string | null {
  return purpose.kind === "generate_tasks" ? (purpose.specs[0]?.artifactId ?? null) : null;
}

export function previewPurposeOf(key: Omit<PurposeKey, "continuing">): PreviewPurpose | undefined {
  if (key.kind === "route") return { kind: "route", ...(key.choice ? { choice: key.choice } : {}) };
  if (key.kind === "generate_tasks") return key.specId ? { kind: "generate_tasks", specArtifactId: key.specId } : { kind: "generate_tasks" };
  return key.kind === "plan_item" && key.planItemId ? { kind: "plan_item", planItemId: key.planItemId } : undefined;
}

export function openPurposeOf(key: PurposeKey, choice: AgentChoice, reviewer: ReviewerChoice | null = null): OpenPurpose | undefined {
  if (key.kind === "route") return { kind: "route", choice, ...(reviewer ? { reviewer } : {}) };
  if (key.kind === "generate_tasks" && key.specId) return { kind: "generate_tasks", specArtifactId: key.specId, choice };
  if (key.kind === "plan_item" && key.planItemId) return { kind: "plan_item", planItemId: key.planItemId, ...(key.force ? { force: true } : {}), ...(key.continuing ? { choice } : {}) };
  return undefined;
}

export function agentProblemOf(choice: AgentChoice | null, agents: AgentOption[]): string | null {
  if (!choice) return null;
  const agent = agents.find((candidate) => candidate.agent === choice.agent);
  return agent && !agent.available ? agent.reason : null;
}
