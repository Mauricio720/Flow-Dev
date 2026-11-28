import { eq } from "drizzle-orm";
import type { CriteriaDao, CriteriaRecord, DecideCriteriaInput, InsertPendingCriteriaInput } from "../../../../application/database/dao/criteriaDao";
import type { Database } from "../../client";
import { taskAcceptanceCriteria } from "../../schema";
import { decideCriteria } from "./criteriaDecision";
import { capturedCriteriaContent } from "./criteriaTimelineQueries";
import { capturedCriteriaVersion, findApprovedForDecision, findCriteria, insertPendingCriteria, readCriteriaProposalContext } from "./criteriaReads";

export class DrizzleCriteriaDao implements CriteriaDao {
  constructor(private readonly database: Database) {}

  readProposalContext(sessionId: string) {
    return readCriteriaProposalContext(this.database, sessionId);
  }

  capturedVersion(taskId: string, path: string) {
    return capturedCriteriaVersion(this.database, taskId, path);
  }

  insertPending(input: InsertPendingCriteriaInput) {
    return insertPendingCriteria(this.database, input);
  }

  decide(input: DecideCriteriaInput) {
    return decideCriteria(this.database, input);
  }

  capturedContent(record: CriteriaRecord) {
    return capturedCriteriaContent(this.database, record);
  }

  findById(id: string) {
    return findCriteria(this.database, eq(taskAcceptanceCriteria.id, id));
  }

  findApprovedForDecision(planningDecisionId: string) {
    return findApprovedForDecision(this.database, planningDecisionId);
  }
}
