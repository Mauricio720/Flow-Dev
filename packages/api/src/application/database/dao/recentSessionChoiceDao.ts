import type { AgentChoice } from "../../terminal/sessionAgentCatalog";

export type RememberedPurpose = "route" | "generate_tasks";

export type RecentChoiceQuery = { projectId: string; userId: string; purpose: RememberedPurpose };

export interface RecentSessionChoiceDao {
  latest(query: RecentChoiceQuery): Promise<AgentChoice | null>;
}
