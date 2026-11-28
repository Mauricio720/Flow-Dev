import type { ReviewPlanningFacts } from "../../../../application/services/review/reviewBasis";
import type { ReviewPlanningSource } from "../../../../application/services/review/reviewStartTarget";
import type { Database } from "../../client";
import { findApprovedForDecision } from "../terminal/criteriaReads";
import { readApprovedPlanning } from "../terminal/terminalPromptSource";

export class DrizzleReviewPlanningSource implements ReviewPlanningSource {
  constructor(private readonly database: Database) {}

  async reviewFacts(taskId: string): Promise<ReviewPlanningFacts | null> {
    const planning = await readApprovedPlanning(this.database, taskId);
    if (!planning) return null;
    const approved = await findApprovedForDecision(this.database, planning.decisionId);
    const approvedCriteria = approved ? { id: approved.id, path: approved.path, approvedBy: approved.decidedByName, approvedAt: approved.decidedAt } : null;
    return { route: planning.route, issueNumber: planning.issue.number, approvedCriteria };
  }
}
