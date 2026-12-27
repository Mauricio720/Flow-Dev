import type { ExecutionReviewRecord, ExecutionReviewRoundRecord, ExecutionReviewState, ExecutionReviewVerdict, ReviewerChoiceRecord } from "../../database/dao/executionReviewDao";
import type { BlockedReason } from "./executionReviewReport";

export type ExecutionReviewAction = "accept" | "guide";
export type ExecutionReviewRoundView = { round: number; verdict: ExecutionReviewVerdict; fulfilled: number; pending: number; blocked: number; reportArtifactId: string; reportVersion: number; reportVersionId: string | null; reportPath: string; blockedReasons: BlockedReason[] };
export type ExecutionReviewView = {
  sessionId: string;
  state: ExecutionReviewState;
  reviewer: ReviewerChoiceRecord;
  rounds: ExecutionReviewRoundView[];
  roundLimit: number | null;
  decision: { kind: "accepted" | "guided"; by: string; at: string } | null;
  actions: ExecutionReviewAction[];
} | null;

export type ViewInput = { review: ExecutionReviewRecord; rounds: ExecutionReviewRoundRecord[]; reasons: Map<string, BlockedReason[]>; canDecide: boolean; roundLimit?: number | null };

const DECISION_ACTIONS: ExecutionReviewAction[] = ["accept", "guide"];
const BLOCKED_STATE = "blocked";
const REVIEWING_STATE = "reviewing";

function roundsSeenBy(review: ExecutionReviewRecord, rounds: ExecutionReviewRoundRecord[]) {
  const lastVisibleRound = review.state === REVIEWING_STATE ? review.round - 1 : review.round;
  return rounds.filter((round) => round.round <= lastVisibleRound);
}

function roundView(round: ExecutionReviewRoundRecord, reasons: BlockedReason[]): ExecutionReviewRoundView {
  const { round: number, verdict, fulfilled, pending, blocked, reportArtifactId, reportVersion, reportVersionId, reportPath } = round;
  return { round: number, verdict, fulfilled, pending, blocked, reportArtifactId, reportVersion, reportVersionId, reportPath, blockedReasons: reasons };
}

function decisionView(review: ExecutionReviewRecord): NonNullable<ExecutionReviewView>["decision"] {
  if (review.state === BLOCKED_STATE || !review.decidedAt) return null;
  return { kind: review.guidance === null ? "accepted" : "guided", by: review.decidedByName ?? "", at: review.decidedAt.toISOString() };
}

export function toExecutionReviewView({ review, rounds, reasons, canDecide, roundLimit = null }: ViewInput): NonNullable<ExecutionReviewView> {
  const latest = rounds.find((round) => round.round === review.round);
  const blockedByLimit = review.state === BLOCKED_STATE && latest?.verdict === "pending" && roundLimit !== null && review.round >= roundLimit;
  return {
    sessionId: review.executionSessionId,
    state: review.state,
    reviewer: review.reviewer,
    rounds: roundsSeenBy(review, rounds).map((round) => roundView(round, reasons.get(round.id) ?? [])),
    roundLimit: blockedByLimit ? roundLimit : null,
    decision: decisionView(review),
    actions: canDecide && review.state === BLOCKED_STATE ? DECISION_ACTIONS : [],
  };
}
