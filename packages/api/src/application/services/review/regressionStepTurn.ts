import type { ReviewCycleRecord } from "../../database/dao/reviewCycleDao";
import type { ReviewCycleWorkerDao, ReviewSessionTurn } from "../../database/dao/reviewCycleWorkerDao";
import type { ReviewCycleFinisher } from "./reviewCycleFinisher";
import type { RegressionStageLoader } from "./regressionStageLoader";
import type { ReviewMessenger } from "./reviewMessenger";
import type { WorkBaseService } from "../worktrees/workBaseService";
import type { SessionLog } from "../terminal/sessionLog";
import { logStageRead } from "./reviewLog";
import { turnTransition } from "./cycleTurnProfile";
import { regressionProfile } from "./cycleProfiles/regressionProfile";
import { failReviewTurn } from "./reviewStepTurnFailure";
import type { WorkNotificationRecorder } from "../notifications/workNotificationRecorder";
import { recordReviewOutcome } from "./reviewNotification";
import type { WorkDocumentRounds } from "../work-documents/workDocumentRounds";
import { recordReviewedRound } from "./reviewedRoundRecorder";
import type { WorkBaseResolution } from "../worktrees/workBaseResolution";
import type { ReviewStepOpen } from "./reviewStepOpen";
import { blockRound } from "./regressionIntegrationStep";
import { runIntegrationTurn } from "./regressionIntegrationTurn";
import { completedAfter } from "./regressionTurnCompletion";

type RegressionTurnDao = Pick<ReviewCycleWorkerDao, "sessionTurn" | "openRound" | "recordReview" | "recordExecution" | "transition">;
export type RegressionStepTurnDeps = { cycles: RegressionTurnDao; loader: Pick<RegressionStageLoader, "load" | "execution" | "integration">; finisher: Pick<ReviewCycleFinisher, "finish">; messenger: Pick<ReviewMessenger, "send">; open: Pick<ReviewStepOpen, "open">; base: Pick<WorkBaseService, "integrate">; resolution?: Pick<WorkBaseResolution, "complete" | "restore">; now: () => Date; log: SessionLog; notifications?: WorkNotificationRecorder; documents?: Pick<WorkDocumentRounds, "reportRecorded"> };

export class RegressionStepTurn {
  constructor(private readonly deps: RegressionStepTurnDeps) {}

  async run(cycle: ReviewCycleRecord) {
    if (!cycle.stepStartedAt || cycle.pendingAction) return;
    if (cycle.stepRole === "integrate") return runIntegrationTurn(this.deps, cycle, (turn, reason) => this.fail(cycle, turn, reason));
    if (cycle.stepRole === "execute") return this.execution(cycle);
    if (!cycle.reviewSessionId) return;
    const turn = await this.deps.cycles.sessionTurn(cycle.reviewSessionId);
    if (!completedAfter(turn, cycle.stepStartedAt)) return;
    const loaded = await this.deps.loader.load(cycle, turn);
    if (!loaded.ok) return this.fail(cycle, turn, loaded.reason);
    if (loaded.stage === "bloqueada") {
      logStageRead(this.deps.log, { cycle, role: cycle.stepRole, sessionId: cycle.reviewSessionId, stage: loaded.stage, reportPath: null, at: this.deps.now() });
      return this.fail(cycle, turn, `A Regressão não conseguiu rodar a suíte: ${loaded.reason ?? "motivo não informado"}`);
    }
    if (loaded.stage === "regressao") return this.fail(cycle, turn, "A sessão da Regressão devolveu uma etapa de execução.");
    if (loaded.stage === "integrada") return this.fail(cycle, turn, "A sessão da Regressão devolveu uma etapa de integração.");
    if (!loaded.reportPath || !loaded.reportVersionId) return this.fail(cycle, turn, "O relatório de Regressão não foi capturado.");
    await this.recordStage(cycle, loaded.stage, loaded.reportPath, loaded.reportVersionId);
  }

  private async recordStage(cycle: ReviewCycleRecord, stage: "aprovada" | "quebras", reportPath: string, reportVersionId: string) {
    const at = this.deps.now();
    const next = turnTransition(cycle, stage);
    await recordReviewedRound(this.deps, { cycle, reportPath, reportVersionId, verdict: next.verdict!, at });
    const updated = await this.deps.cycles.transition({ cycleId: cycle.id, revision: cycle.revision, next: { state: next.state, stepRole: next.role, round: next.round, stepStartedAt: null, endedAt: next.ends ? at : undefined, failure: null } });
    if (!updated) return;
    logStageRead(this.deps.log, { cycle, role: cycle.stepRole, sessionId: cycle.reviewSessionId!, stage, reportPath, at });
    await recordReviewOutcome({ notifications: this.deps.notifications, cycle, state: next.state, round: next.round });
    if (next.ends) await this.deps.finisher.finish(updated, at);
  }

  private async execution(cycle: ReviewCycleRecord) {
    if (!cycle.executeSessionId) return;
    const turn = await this.deps.cycles.sessionTurn(cycle.executeSessionId);
    if (!completedAfter(turn, cycle.stepStartedAt!)) return;
    const loaded = await this.deps.loader.execution(cycle, turn);
    if (!loaded.ok) return this.fail(cycle, turn, loaded.reason);
    if (loaded.stage !== "regressao") return this.fail(cycle, turn, "A sessão de correção terminou sem devolver o ciclo à Regressão.");
    const at = this.deps.now();
    const next = turnTransition(cycle, loaded.stage);
    const integrated = await this.deps.base.integrate({ taskId: cycle.taskId, projectId: cycle.projectId, cycleId: cycle.id, round: next.round, actorId: cycle.startedBy });
    if (integrated.kind !== "ready") {
      await this.deps.cycles.recordExecution({ cycleId: cycle.id, number: cycle.round, executeSessionId: cycle.executeSessionId, executedAt: at });
      return void await blockRound({ cycle, cycles: this.deps.cycles, open: this.deps.open, messenger: this.deps.messenger, now: this.deps.now }, integrated, { round: next.round });
    }
    const updated = await this.deps.cycles.transition({ cycleId: cycle.id, revision: cycle.revision, next: { state: next.state, stepRole: next.role, round: next.round, stepStartedAt: at, codeTree: integrated.codeTree, failure: null } });
    if (!updated) return;
    logStageRead(this.deps.log, { cycle, role: "execute", sessionId: cycle.executeSessionId!, stage: loaded.stage, reportPath: null, at });
    await this.deps.cycles.recordExecution({ cycleId: cycle.id, number: cycle.round, executeSessionId: cycle.executeSessionId, executedAt: at });
    await this.deps.cycles.openRound({ cycleId: cycle.id, number: next.round, reviewSessionId: updated.reviewSessionId, executeSessionId: updated.executeSessionId });
    if (!updated.reviewSessionId) return;
    const content = regressionProfile.prompts.regressionRerunPrompt({ folder: updated.tasksFolder, round: updated.round, date: at });
    await this.deps.messenger.send({ cycle: updated, role: "regression", sessionId: updated.reviewSessionId, content, round: updated.round, startedAt: at });
  }

  private async fail(cycle: ReviewCycleRecord, turn: ReviewSessionTurn, reason: string) {
    const sessionId = cycle.stepRole === "execute" || cycle.stepRole === "integrate" ? cycle.executeSessionId! : cycle.reviewSessionId!;
    await failReviewTurn({ cycles: this.deps.cycles, cycle, sessionId, reason, turnEndedAt: turn.lastTurnEndedAt!, at: this.deps.now(), log: this.deps.log, notifications: this.deps.notifications });
    await this.deps.resolution?.restore({ taskId: cycle.taskId, projectId: cycle.projectId, cycleId: cycle.id, failure: reason, operatorId: cycle.startedBy });
  }
}
