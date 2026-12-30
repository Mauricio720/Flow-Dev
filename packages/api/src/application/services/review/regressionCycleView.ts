import type { RegressionCycleView, ReviewCycleRecord } from "../../database/dao/reviewCycleDao";
import type { WorkCodeService } from "../worktrees/workCodeService";
import { reportsUnrestoredFolder } from "../worktrees/restoreFailure";

export type RegressionCodeSituation = "current" | "changed" | "unknown";
type DecidedCycle = Pick<ReviewCycleRecord, "state" | "codeTree" | "taskId" | "projectId">;

export function isDecidedRegression(state: ReviewCycleRecord["state"]) {
  return state === "approved" || state === "accepted";
}

export async function regressionCodeSituation(code: Pick<WorkCodeService, "current">, cycle: DecidedCycle): Promise<RegressionCodeSituation> {
  if (!isDecidedRegression(cycle.state)) return "current";
  if (!cycle.codeTree) return "unknown";
  const tree = await code.current({ taskId: cycle.taskId, projectId: cycle.projectId });
  if (!tree) return "unknown";
  return tree === cycle.codeTree ? "current" : "changed";
}

export function regressionCycleView(input: { view: RegressionCycleView; endedAt: Date | null; code: RegressionCodeSituation; needsAnswer: boolean }) {
  const { view } = input;
  const rounds = view.rounds.map((round) => ({ number: round.number, verdict: round.verdict, reportVersionId: round.reportVersionId, at: round.at, integration: round.integration }));
  const sessions = { regression: view.sessions.review, execute: view.sessions.execute };
  return { id: view.id, state: view.state, stepRole: view.stepRole, integration: view.integration, round: view.round, revision: view.revision, ...outcomeReasons(view), pending: view.pendingAction !== null, needsAnswer: input.needsAnswer, code: input.code, endedBy: view.endedByName, endedAt: input.endedAt, sessions, rounds };
}

function outcomeReasons(view: RegressionCycleView) {
  const unrestored = view.integration?.failure;
  if (!reportsUnrestoredFolder(unrestored)) return { failure: view.failure, stopReason: view.stopReason };
  return { failure: view.state === "failed" ? unrestored : view.failure, stopReason: view.state === "stopped" ? unrestored : view.stopReason };
}
