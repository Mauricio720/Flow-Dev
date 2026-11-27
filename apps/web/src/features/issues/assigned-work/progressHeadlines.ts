import { agentLabel } from "./agentChoiceCopy";
import type { ActiveProgress } from "./contract";
import { EXECUTION_STAGE_LABEL, SESSION_STATUS_LABEL } from "./executionCopy";
import { TASKS_UNREADABLE_HEADLINE, tasksDoneHeadline } from "./progressCopy";
import { REVIEW_AWAITING_ANSWER, caveatsHeadline, executingWith, failedRoundHeadline, reviewingWith, roundPrefix } from "./reviewCopy";

type ReviewProgress = NonNullable<ActiveProgress["review"]>;

const CAVEATS_STATE = "caveats";
const FAILED_STATE = "failed";
const REVIEWING_STATE = "reviewing";

export function tasksHeadline(tasks: ActiveProgress["tasks"]) {
  if (tasks === null) return TASKS_UNREADABLE_HEADLINE;
  return tasksDoneHeadline(tasks.completed, tasks.total);
}

export function sessionHeadline(session: ActiveProgress["session"]) {
  if (session === null) return EXECUTION_STAGE_LABEL;
  return `Sessão do ${agentLabel(session.agent)}: ${SESSION_STATUS_LABEL[session.status]}`;
}

export function reviewProgressHeadline(review: ReviewProgress) {
  if (review.needsAnswer) return `${roundPrefix(review.round)}${REVIEW_AWAITING_ANSWER}`;
  if (review.state === CAVEATS_STATE) return caveatsHeadline(review.round);
  if (review.state === FAILED_STATE) return failedRoundHeadline(review.round);
  if (review.state === REVIEWING_STATE) return reviewingWith(review.round, agentLabel(review.reviewer));
  return executingWith(review.round, agentLabel(review.executor));
}
