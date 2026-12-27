export type ExecutionReviewState = "implementing" | "reviewing" | "fixing" | "blocked" | "approved" | "accepted";
export type ExecutionReviewVerdict = "approved" | "pending" | "blocked";
export type ReviewerChoiceRecord = { mode: "same" } | { mode: "other"; agent: string; model: string; effort: string | null };
export type DaoTransaction = { readonly transactionBrand: "dao-transaction" };

export type ExecutionReviewRecord = {
  id: string;
  taskId: string;
  executionSessionId: string;
  reviewer: ReviewerChoiceRecord;
  reviewerSessionId: string | null;
  state: ExecutionReviewState;
  round: number;
  decidedByUserId: string | null;
  decidedByName: string | null;
  decidedAt: Date | null;
  decisionRequestKey: string | null;
  guidance: string | null;
  createdAt: Date;
  updatedAt: Date;
};

export type ExecutionReviewRoundRecord = {
  id: string;
  reviewId: string;
  round: number;
  criteriaId: string;
  reportArtifactId: string;
  reportVersion: number;
  reportVersionId: string | null;
  reportPath: string;
  verdict: ExecutionReviewVerdict;
  fulfilled: number;
  pending: number;
  blocked: number;
  recordedAt: Date;
};

export type CapturedReport = { artifactId: string; version: number; versionId: string; content: string };
export type ReviewEffects = { at: Date; messages: { sessionId: string; content: string }[]; endSessionIds: string[] };
export type CreateExecutionReviewInput = { taskId: string; executionSessionId: string; reviewer: ReviewerChoiceRecord };
export type StartRoundInput = { reviewId: string; effects: ReviewEffects };
export type RoundReport = Pick<ExecutionReviewRoundRecord, "criteriaId" | "reportArtifactId" | "reportVersion" | "verdict" | "fulfilled" | "pending" | "blocked">;
export type RecordRoundInput = { reviewId: string; report: RoundReport; nextState: ExecutionReviewState; effects: ReviewEffects };
export type DecideReviewInput = { reviewId: string; decision: "accept" | "guide"; guidance: string | null; actorId: string; requestKey: string; effects: ReviewEffects };
export type DecideReviewOutcome = { outcome: "decided" | "replayed" | "already_decided" | "not_found"; record: ExecutionReviewRecord | null };

export interface ExecutionReviewDao {
  create(tx: DaoTransaction, input: CreateExecutionReviewInput): Promise<ExecutionReviewRecord>;
  findBySession(sessionId: string): Promise<ExecutionReviewRecord | null>;
  findLatestForTask(taskId: string): Promise<ExecutionReviewRecord | null>;
  listRounds(reviewId: string): Promise<ExecutionReviewRoundRecord[]>;
  listEligibleForRound(hostId: string): Promise<ExecutionReviewRecord[]>;
  listReviewing(hostId: string): Promise<ExecutionReviewRecord[]>;
  listAbandonedReviewerSessionIds(hostId: string): Promise<string[]>;
  pendingReportText(sessionId: string): Promise<string | null>;
  endedTurnWithoutReport(sessionId: string): Promise<boolean>;
  capturedReport(taskId: string, path: string): Promise<CapturedReport | null>;
  reportContent(artifactId: string, version: number): Promise<string | null>;
  startRound(input: StartRoundInput): Promise<ExecutionReviewRecord | null>;
  recordRound(input: RecordRoundInput): Promise<ExecutionReviewRecord | null>;
  setReviewerSession(reviewId: string, sessionId: string): Promise<void>;
  decide(input: DecideReviewInput): Promise<DecideReviewOutcome>;
}
