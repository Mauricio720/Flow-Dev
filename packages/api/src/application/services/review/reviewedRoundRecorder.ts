import type { ReviewCycleWorkerDao } from "../../database/dao/reviewCycleWorkerDao";
import type { ReviewCycleRecord } from "../../database/dao/reviewCycleDao";
import type { WorkDocumentRounds } from "../work-documents/workDocumentRounds";
import type { ReviewVerdict } from "./reviewCycleTypes";

type RoundRecorderDeps = { cycles: Pick<ReviewCycleWorkerDao, "openRound" | "recordReview">; documents?: Pick<WorkDocumentRounds, "reportRecorded"> };
type ReviewedRound = { cycle: ReviewCycleRecord; reportPath: string; reportVersionId: string; verdict: ReviewVerdict; at: Date };

export async function recordReviewedRound(deps: RoundRecorderDeps, input: ReviewedRound) {
  const { cycle, reportPath, reportVersionId, verdict, at } = input;
  await deps.cycles.openRound({ cycleId: cycle.id, number: cycle.round, reviewSessionId: cycle.reviewSessionId, executeSessionId: cycle.executeSessionId });
  await deps.cycles.recordReview({ cycleId: cycle.id, number: cycle.round, verdict, reportPath, reportVersionId, reviewSessionId: cycle.reviewSessionId!, reviewedAt: at });
  await deps.documents?.reportRecorded({ cycle, reportVersionId });
}
