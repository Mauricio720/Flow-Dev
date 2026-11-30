import { TaskError } from "../../tasks/taskErrors";
import type { QaStage } from "./qaStageValidation";
import type { CycleStepRole, CycleTransition, ReviewAction, ReviewCycleState, ReviewVerdict } from "../reviewCycleTypes";

const QA_ACTIONS_BY_STATE: Partial<Record<ReviewCycleState, ReviewAction[]>> = {
  reviewing: ["stop"],
  executing: ["stop"],
  caveats: ["accept", "fix"],
  failed: ["retry", "stop"],
};

export type QaCyclePosition = { state: ReviewCycleState; role: CycleStepRole; round: number };
type QaTransitionInput = { state: ReviewCycleState; role: CycleStepRole; round: number; verdict?: ReviewVerdict | null; ends?: boolean };

function transition(input: QaTransitionInput): CycleTransition {
  return { verdict: null, ends: false, ...input };
}

function invalidTransition(): never {
  throw new TaskError("review_action_invalid");
}

export function allowedQaActions(state: ReviewCycleState): ReviewAction[] {
  return [...(QA_ACTIONS_BY_STATE[state] ?? [])];
}

export function applyQaAction(position: QaCyclePosition, action: ReviewAction): CycleTransition {
  if (!allowedQaActions(position.state).includes(action)) return invalidTransition();
  if (action === "stop") return transition({ state: "stopped", role: position.role, round: position.round, ends: true });
  if (position.state === "caveats" && action === "accept") return transition({ state: "accepted", role: position.role, round: position.round, ends: true });
  if (position.state === "caveats" && action === "fix") return transition({ state: "executing", role: "execute", round: position.round });
  if (action === "retry") return transition({ state: position.role === "execute" ? "executing" : "reviewing", role: position.role, round: position.round });
  return invalidTransition();
}

function qaPlanStage(position: QaCyclePosition, stage: QaStage): CycleTransition {
  if (stage === "plano") return transition({ state: "reviewing", role: "qa", round: position.round });
  if (stage === "bloqueada") return transition({ state: "failed", role: "qa_plan", round: position.round });
  return invalidTransition();
}

function qaTestStage(position: QaCyclePosition, stage: QaStage): CycleTransition {
  if (stage === "execute") return transition({ state: "executing", role: "execute", round: position.round, verdict: "rejected" });
  if (stage === "aprovada") return transition({ state: "approved", role: "qa", round: position.round, verdict: "approved", ends: true });
  if (stage === "ressalvas") return transition({ state: "caveats", role: "qa", round: position.round, verdict: "caveats" });
  if (stage === "bloqueada") return transition({ state: "failed", role: "qa", round: position.round });
  return invalidTransition();
}

export function applyQaStage(position: QaCyclePosition, stage: QaStage): CycleTransition {
  if ((position.state === "reviewing" || position.state === "failed") && position.role === "qa_plan") return qaPlanStage(position, stage);
  if ((position.state === "reviewing" || position.state === "failed") && position.role === "qa") return qaTestStage(position, stage);
  if ((position.state === "executing" || position.state === "failed") && position.role === "execute" && stage === "qa") return transition({ state: "reviewing", role: "qa", round: position.round + 1 });
  return invalidTransition();
}
