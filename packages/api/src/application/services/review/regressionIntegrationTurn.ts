import type { ReviewCycleRecord } from "../../database/dao/reviewCycleDao";
import type { ReviewSessionTurn } from "../../database/dao/reviewCycleWorkerDao";
import type { RegressionStepTurnDeps } from "./regressionStepTurn";
import { regressionProfile } from "./cycleProfiles/regressionProfile";
import { completedAfter } from "./regressionTurnCompletion";
import { turnTransition } from "./cycleTurnProfile";

const FIRST_ROUND = 1;
type Fail = (turn: ReviewSessionTurn, reason: string) => Promise<void>;

export async function runIntegrationTurn(deps: RegressionStepTurnDeps, cycle: ReviewCycleRecord, fail: Fail) {
  if (!cycle.executeSessionId) return;
  const turn = await deps.cycles.sessionTurn(cycle.executeSessionId);
  if (!completedAfter(turn, cycle.stepStartedAt!)) return;
  const loaded = await deps.loader.integration(cycle, turn);
  if (!loaded.ok) return fail(turn, loaded.reason);
  if (loaded.stage === "bloqueada") return fail(turn, loaded.reason ?? "A integração foi bloqueada.");
  if (loaded.stage !== "integrada" || !deps.resolution || !loaded.reportContent) return fail(turn, "A etapa de integração não trouxe um relatório válido.");
  const completed = await deps.resolution.complete({ taskId: cycle.taskId, projectId: cycle.projectId, cycleId: cycle.id, folder: cycle.tasksFolder, report: loaded.reportContent });
  if (completed.kind === "invalid") return fail(turn, completed.reason);
  await startRound(deps, cycle, completed.codeTree);
}

async function startRound(deps: RegressionStepTurnDeps, cycle: ReviewCycleRecord, codeTree: string | null) {
  const at = deps.now();
  const next = turnTransition(cycle, "integrada");
  const updated = await deps.cycles.transition({ cycleId: cycle.id, revision: cycle.revision, next: { state: next.state, stepRole: next.role, round: next.round, stepStartedAt: at, codeTree, failure: null } });
  if (!updated) return;
  const input = { folder: updated.tasksFolder, round: updated.round, date: at };
  const content = updated.round > FIRST_ROUND ? regressionProfile.prompts.regressionRerunPrompt(input) : regressionProfile.prompts.regressionRunPrompt(input);
  if (!updated.reviewSessionId) return void await deps.open.open({ cycle: updated, role: "regression", reportPath: "", prompt: content });
  await deps.messenger.send({ cycle: updated, role: "regression", sessionId: updated.reviewSessionId, content, round: updated.round, startedAt: at });
}
