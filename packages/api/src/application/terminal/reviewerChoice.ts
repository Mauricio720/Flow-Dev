import type { AgentChoice } from "./sessionAgentCatalog";

export type ReviewerChoice = { mode: "same" } | { mode: "other"; choice: AgentChoice };
export const SAME_REVIEWER: ReviewerChoice = { mode: "same" };
