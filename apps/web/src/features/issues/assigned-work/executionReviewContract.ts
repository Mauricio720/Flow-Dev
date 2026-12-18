import type { RouterOutputs } from "@flow-dev/api";

export type ExecutionReviewData = NonNullable<RouterOutputs["tasks"]["executionReview"]["get"]>;
export type ExecutionReviewRound = ExecutionReviewData["rounds"][number];
export type ExecutionReviewState = ExecutionReviewData["state"];
export type ExecutionReviewAction = ExecutionReviewData["actions"][number];
