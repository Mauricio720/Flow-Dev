import { eq } from "drizzle-orm";
import type { ReviewCycleRecord } from "../../../../application/database/dao/reviewCycleDao";
import type { DirectContractFacts, ReviewContractSource } from "../../../../application/services/review/reviewDirectContract";
import type { Database } from "../../client";
import { taskAcceptanceCriteria } from "../../schema";
import { findCriteria } from "../terminal/criteriaReads";
import { capturedCriteriaContent } from "../terminal/criteriaTimelineQueries";
import { readApprovedPlanning } from "../terminal/terminalPromptSource";

export class DrizzleReviewContractSource implements ReviewContractSource {
  constructor(private readonly database: Database) {}

  async factsFor(cycle: ReviewCycleRecord): Promise<DirectContractFacts | null> {
    const planning = await readApprovedPlanning(this.database, cycle.taskId);
    if (!planning) return null;
    return { issue: planning.issue, criteria: cycle.criteriaId ? await this.criteriaOf(cycle.criteriaId) : null };
  }

  private async criteriaOf(criteriaId: string) {
    const record = await findCriteria(this.database, eq(taskAcceptanceCriteria.id, criteriaId));
    if (!record) return null;
    const content = await capturedCriteriaContent(this.database, record);
    return content === null ? null : { path: record.path, version: record.artifactVersion, content };
  }
}
