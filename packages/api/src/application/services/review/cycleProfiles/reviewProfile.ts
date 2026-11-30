import { TaskError } from "../../tasks/taskErrors";
import type { ReviewAction, ReviewCycleState, ReviewRole, ReviewStage, ReviewTransition } from "../reviewCycleTypes";
import { reportNotNewReason, stageNotUpdatedReason } from "../reviewCopy";
import { caveatsPrompt, executeContinuation, executeInitialPrompt, reviewContinuation, reviewInitialPrompt, stageDocumentPath } from "../reviewPrompts";
import type { RetryPromptInput } from "../reviewRetryPrompt";
import { retryPrompt } from "../reviewRetryPrompt";
import { readStage, type StageReadInput, type StageReadResult } from "../reviewStageReader";
import type { CycleProfile } from "./cycleProfile";

const NEXT_ROUND = 1;
const ACCEPTABLE_STATES: readonly ReviewCycleState[] = ["caveats", "approved"];

export type ReviewCyclePosition = { state: ReviewCycleState; role: ReviewRole; round: number };
type TransitionInput = Pick<ReviewTransition, "state" | "role" | "round"> & Partial<Pick<ReviewTransition, "verdict" | "ends">>;

const ACTIONS_BY_STATE: Record<ReviewCycleState, ReviewAction[]> = {
  reviewing: ["stop"],
  executing: ["stop"],
  caveats: ["accept", "fix"],
  failed: ["retry", "stop"],
  approved: ["accept"],
  accepted: [],
  stopped: [],
};

function transition(input: TransitionInput): ReviewTransition {
  return { verdict: null, ends: false, ...input };
}

function invalidTransition(): never {
  throw new TaskError("review_action_invalid");
}

export function allowedActions(state: ReviewCycleState): ReviewAction[] {
  return [...ACTIONS_BY_STATE[state]];
}

export function applyAction(position: ReviewCyclePosition, action: ReviewAction): ReviewTransition {
  if (!allowedActions(position.state).includes(action)) return invalidTransition();
  if (action === "stop") return transition({ state: "stopped", role: position.role, round: position.round, ends: true });
  if (ACCEPTABLE_STATES.includes(position.state) && action === "accept") return transition({ state: "accepted", role: position.role, round: position.round, ends: true });
  if (position.state === "caveats" && action === "fix") return transition({ state: "executing", role: "execute", round: position.round });
  if (action === "retry") return transition({ state: position.role === "review" ? "reviewing" : "executing", role: position.role, round: position.round });
  return invalidTransition();
}

function reviewStage(position: ReviewCyclePosition, stage: ReviewStage): ReviewTransition {
  if (stage === "execute") return transition({ state: "executing", role: "execute", round: position.round, verdict: "rejected" });
  if (stage === "aprovada") return transition({ state: "approved", role: "review", round: position.round, verdict: "approved", ends: true });
  if (stage === "ressalvas") return transition({ state: "caveats", role: "review", round: position.round, verdict: "caveats" });
  return invalidTransition();
}

export function applyStage(position: ReviewCyclePosition, stage: ReviewStage): ReviewTransition {
  if (position.role === "review" && (position.state === "reviewing" || position.state === "failed")) return reviewStage(position, stage);
  if (position.role === "execute" && (position.state === "executing" || position.state === "failed") && stage === "review") return transition({ state: "reviewing", role: "review", round: position.round + NEXT_ROUND });
  return invalidTransition();
}

export type ReviewProfile = CycleProfile & {
  stageDocumentPath: typeof stageDocumentPath;
  readStage: (input: StageReadInput) => StageReadResult;
  prompts: { reviewInitial: typeof reviewInitialPrompt; reviewContinuation: typeof reviewContinuation; executeInitial: typeof executeInitialPrompt; executeContinuation: typeof executeContinuation; caveats: typeof caveatsPrompt; retry: (input: RetryPromptInput) => string };
  rules: { allowedActions: typeof allowedActions; applyAction: typeof applyAction; applyStage: typeof applyStage };
  reasons: { reportNotNew: typeof reportNotNewReason; stageNotUpdated: typeof stageNotUpdatedReason };
};

export const reviewProfile: ReviewProfile = {
  kind: "review",
  roles: {
    review: { purpose: "review", stages: ["execute", "aprovada", "ressalvas"], documentPath: stageDocumentPath },
    execute: { purpose: "review_execute", stages: ["review"], documentPath: stageDocumentPath },
  },
  stageDocumentPath,
  readStage,
  prompts: { reviewInitial: reviewInitialPrompt, reviewContinuation, executeInitial: executeInitialPrompt, executeContinuation, caveats: caveatsPrompt, retry: retryPrompt },
  rules: { allowedActions, applyAction, applyStage },
  reasons: { reportNotNew: reportNotNewReason, stageNotUpdated: stageNotUpdatedReason },
};
