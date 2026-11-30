import { agentChoiceLabel } from "./agentChoiceCopy";
import type { QaCycleView } from "./qaContract";
import { QA_AWAITING_ANSWER, QA_AWAITING_OPERATOR, QA_NOT_STARTED, qaAcceptedHeadline, qaApprovedHeadline, qaAwaiting, qaCaveatsHeadline, qaExecutingWith, qaFailedHeadline, qaPlanningWith, qaStoppedByYouHeadline, qaStoppedHeadline, qaTestingWith } from "./qaCopy";

const PLANNING_ROLE = "qa_plan";

function activeHeadline(cycle: QaCycleView, reader: boolean) {
  if (cycle.needsAnswer) return qaAwaiting(cycle.round, reader ? QA_AWAITING_OPERATOR : QA_AWAITING_ANSWER);
  if (cycle.state === "executing") return qaExecutingWith(cycle.round, agentChoiceLabel(cycle.executor));
  const choice = agentChoiceLabel(cycle.qa);
  return cycle.stepRole === PLANNING_ROLE ? qaPlanningWith(cycle.round, choice) : qaTestingWith(cycle.round, choice);
}

function stoppedHeadline(cycle: QaCycleView) {
  return cycle.stopReason === null ? qaStoppedByYouHeadline(cycle.round) : qaStoppedHeadline(cycle.round, cycle.stopReason);
}

export function qaHeadline(cycle: QaCycleView | null, reader: boolean): string {
  if (cycle === null) return QA_NOT_STARTED;
  if (cycle.state === "reviewing" || cycle.state === "executing") return activeHeadline(cycle, reader);
  if (cycle.state === "caveats") return qaCaveatsHeadline(cycle.round);
  if (cycle.state === "failed") return qaFailedHeadline(cycle.round, cycle.failure);
  if (cycle.state === "approved") return qaApprovedHeadline(cycle.round);
  return cycle.state === "accepted" ? qaAcceptedHeadline(cycle.round) : stoppedHeadline(cycle);
}
