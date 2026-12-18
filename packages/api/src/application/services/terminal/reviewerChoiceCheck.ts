import type { ReviewerChoiceRecord } from "../../database/dao/executionReviewDao";
import type { ReviewerChoice } from "../../terminal/reviewerChoice";
import { requireValidChoice } from "../review/reviewStartChecks";
import { TaskError } from "../tasks/taskErrors";
import type { ChoiceValidation } from "./routeSwitchChoice";

export type ReviewerChoiceCheckInput = { reviewer?: ReviewerChoice; taskId: string; validation?: ChoiceValidation };

const SESSION_SUFFIX = "da sessão.";
const REVIEW_SUFFIX = "da revisão.";
const SAME_RECORD: ReviewerChoiceRecord = { mode: "same" };

function forReview(error: unknown): unknown {
  if (!(error instanceof TaskError)) return error;
  const message = error.fieldErrors?.message;
  if (!message?.endsWith(SESSION_SUFFIX)) return error;
  const adjusted = `${message.slice(0, -SESSION_SUFFIX.length)}${REVIEW_SUFFIX}`;
  return new TaskError(error.reason, { ...error.fieldErrors, message: adjusted }, error);
}

export async function resolveReviewerChoice(input: ReviewerChoiceCheckInput): Promise<ReviewerChoiceRecord> {
  const { reviewer, validation } = input;
  if (!reviewer || reviewer.mode === "same") return SAME_RECORD;
  if (!validation) throw new Error("reviewer_choice_validation_unavailable");
  const codex = await validation.catalog.codexStatus(input.taskId);
  try {
    requireValidChoice(reviewer.choice, validation.agents, codex);
  } catch (error) {
    throw forReview(error);
  }
  return { mode: "other", ...reviewer.choice };
}
