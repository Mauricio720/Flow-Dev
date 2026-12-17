import type { ExecutionReviewRecord, ReviewEffects } from "../../database/dao/executionReviewDao";
import { fixRequestPrompt } from "./executionReviewPrompts";
import type { VerdictStep } from "./executionReviewRules";

export type OutcomeInput = { review: ExecutionReviewRecord; step: VerdictStep; reportPath: string; at: Date };

export function sessionsToEnd(review: ExecutionReviewRecord): string[] {
  const ids = [review.executionSessionId, review.reviewerSessionId];
  return [...new Set(ids.filter((id): id is string => id !== null))];
}

export function outcomeEffects({ review, step, reportPath, at }: OutcomeInput): ReviewEffects {
  if (step.action === "close") return { at, messages: [], endSessionIds: sessionsToEnd(review) };
  if (step.action === "block") return { at, messages: [], endSessionIds: [] };
  const content = fixRequestPrompt({ round: review.round, reportPath });
  return { at, messages: [{ sessionId: review.executionSessionId, content }], endSessionIds: [] };
}
