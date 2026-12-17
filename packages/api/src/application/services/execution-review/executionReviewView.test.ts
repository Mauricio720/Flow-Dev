import { describe, expect, it } from "vitest";
import type { ExecutionReviewRecord, ExecutionReviewRoundRecord } from "../../database/dao/executionReviewDao";
import { toExecutionReviewView } from "./executionReviewView";

const AT = new Date("2026-12-17T20:00:00Z");

function reviewOf(patch: Partial<ExecutionReviewRecord>): ExecutionReviewRecord {
  return { id: "review", taskId: "task", executionSessionId: "session", reviewer: { mode: "same" }, reviewerSessionId: null, state: "reviewing", round: 1, decidedByUserId: null, decidedByName: null, decidedAt: null, decisionRequestKey: null, guidance: null, createdAt: AT, updatedAt: AT, ...patch };
}

function roundOf(round: number): ExecutionReviewRoundRecord {
  return { id: `round-${round}`, reviewId: "review", round, criteriaId: "criteria", reportArtifactId: "artifact", reportVersion: round, verdict: "blocked", fulfilled: 3, pending: 0, blocked: 1, recordedAt: AT };
}

const view = (review: ExecutionReviewRecord, rounds: ExecutionReviewRoundRecord[]) => toExecutionReviewView({ review, rounds, reasons: new Map(), canDecide: false });

describe("execution review view", () => {
  it("does not show a round that was recorded after the review was read as still reviewing it", () => {
    expect(view(reviewOf({ state: "reviewing", round: 1 }), [roundOf(1)]).rounds).toEqual([]);
  });

  it("keeps the earlier rounds while a later round is being reviewed", () => {
    expect(view(reviewOf({ state: "reviewing", round: 2 }), [roundOf(1), roundOf(2)]).rounds.map((round) => round.round)).toEqual([1]);
  });

  it("keeps every recorded round once the review left the reviewing state", () => {
    expect(view(reviewOf({ state: "blocked", round: 2 }), [roundOf(1), roundOf(2)]).rounds.map((round) => round.round)).toEqual([1, 2]);
  });

  it("ignores a round newer than the review that was read", () => {
    expect(view(reviewOf({ state: "fixing", round: 1 }), [roundOf(1), roundOf(2)]).rounds.map((round) => round.round)).toEqual([1]);
  });
});
