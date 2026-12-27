import type { ExecutionReviewData, ExecutionReviewRound } from "@/features/issues/assigned-work/executionReviewContract";

export const REVIEW_SESSION_ID = "00000000-0000-4000-8000-0000000000e1";
export const REPORT_ARTIFACT_ID = "00000000-0000-4000-8000-0000000000f1";
export const DECIDED_AT = new Date(2026, 11, 16, 14, 5).toISOString();

export function roundOf(round: number, patch: Partial<ExecutionReviewRound> = {}): ExecutionReviewRound {
  return { round, verdict: "approved", fulfilled: 4, pending: 0, blocked: 0, reportArtifactId: REPORT_ARTIFACT_ID, reportVersion: round, reportVersionId: `00000000-0000-4000-8000-00000000f1${String(round).padStart(2, "0")}`, reportPath: "docs/specs/login/revisao.md", blockedReasons: [], ...patch };
}

export function executionReviewOf(patch: Partial<ExecutionReviewData> = {}): ExecutionReviewData {
  return { sessionId: REVIEW_SESSION_ID, state: "approved", reviewer: { mode: "same" }, rounds: [roundOf(1)], roundLimit: null, decision: null, actions: [], ...patch };
}

export const blockedReview = (actions: ExecutionReviewData["actions"] = ["accept", "guide"]) => executionReviewOf({
  state: "blocked",
  rounds: [roundOf(1, { verdict: "pending", fulfilled: 3, pending: 1 }), roundOf(2, { verdict: "blocked", fulfilled: 3, blocked: 1, blockedReasons: [{ id: "CA-04", reason: "o ambiente não tem a variável SMTP_HOST" }] })],
  actions,
});
