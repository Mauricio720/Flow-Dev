import type { ReviewCycleRecord } from "../../database/dao/reviewCycleDao";
import type { ReviewSessionTurn } from "../../database/dao/reviewCycleWorkerDao";
import type { CycleTurnDeps } from "./cycleTurnTypes";
import { qaProfile } from "./cycleProfiles/qaProfile";
import { handoverExecution, handoverReview } from "./cycleTurnHandover";
import { loadReviewTurn, recordCycleRound, turnTransition } from "./cycleTurnProfile";
import { failReviewTurn } from "./reviewStepTurnFailure";
import { logStageRead } from "./reviewLog";
import { recordReviewFailure, recordReviewOutcome } from "./reviewNotification";
import type { WorkNotificationRecorder } from "../notifications/workNotificationRecorder";
import type { CaveatsAutoFix } from "./caveatsAutoFix";
import type { RoundLimitReader } from "../automation/roundLimit";
import { reviewRoundLimit } from "./reviewRoundLimit";

export type QaStepTurnDeps = CycleTurnDeps & { roundLimit?: RoundLimitReader; notifications?: WorkNotificationRecorder; autoFix?: Pick<CaveatsAutoFix, "request"> };

export class QaStepTurn {
  constructor(private readonly deps: QaStepTurnDeps) {}

  async run(cycle: ReviewCycleRecord) {
    if (!cycle.stepStartedAt || cycle.pendingAction) return;
    const sessionId = cycle.stepRole === "execute" ? cycle.executeSessionId : cycle.reviewSessionId;
    const turn = sessionId ? await this.deps.cycles.sessionTurn(sessionId) : null;
    if (!turn || turn.pending || !turn.lastTurnEndedAt || turn.lastTurnEndedAt <= cycle.stepStartedAt) return;
    if (cycle.stepRole === "execute") return this.execution(cycle, turn);
    return this.review(cycle, turn);
  }

  private async review(cycle: ReviewCycleRecord, turn: ReviewSessionTurn) {
    const loaded = await loadReviewTurn(this.deps, cycle, turn);
    if (!loaded.ok) return this.fail(cycle, turn, loaded.reason);
    const next = turnTransition(cycle, loaded.stage);
    const at = this.deps.now();
    if (loaded.stage === "bloqueada") return this.blocked({ cycle, turn, reason: "reason" in loaded ? loaded.reason : null, at });
    if (loaded.stage === "plano") return this.plan(cycle, at);
    if (!loaded.reportPath || !next.verdict) return this.fail(cycle, turn, "O relatório de QA não foi capturado.");
    await recordCycleRound(this.deps, { cycle, checkoutPath: turn.checkoutPath, reportPath: loaded.reportPath, reportVersionId: loaded.reportVersionId, verdict: next.verdict, at });
    const waits = next.ends || next.state === "caveats";
    const limited = await reviewRoundLimit({ reader: this.deps.roundLimit, cycle, verdict: next.verdict, at });
    const nextCycle = limited ?? { state: next.state, stepRole: next.role, round: next.round, stepStartedAt: waits ? null : at, endedBy: next.ends ? null : undefined, endedAt: next.ends ? at : undefined, failure: null };
    const updated = await this.deps.cycles.transition({ cycleId: cycle.id, revision: cycle.revision, next: nextCycle });
    if (!updated) return;
    const report = loaded.reportVersionId ? await this.deps.cycles.reportContentVersion(loaded.reportVersionId) : null;
    const autoFixed = limited ? false : (await this.deps.autoFix?.request({ cycle: updated, report, at })) ?? false;
    if (limited) await recordReviewFailure({ notifications: this.deps.notifications, cycle: updated, detail: limited.failure ?? undefined });
    else if (!autoFixed) await recordReviewOutcome({ notifications: this.deps.notifications, cycle, state: next.state, round: next.round, detail: report ?? undefined });
    logStageRead(this.deps.log, { cycle, role: cycle.stepRole, sessionId: cycle.reviewSessionId!, stage: loaded.stage, reportPath: loaded.reportPath, at });
    if (!limited && next.state === "executing") await handoverExecution(this.deps, { cycle: updated, reportPath: loaded.reportPath, at });
    if (next.ends) await this.deps.finisher.finish(updated, at);
  }

  private async execution(cycle: ReviewCycleRecord, turn: ReviewSessionTurn) {
    const loaded = await this.deps.loader.execution(cycle, turn);
    if (!loaded.ok) return this.fail(cycle, turn, loaded.reason);
    const expected = cycle.kind === "qa" ? "qa" : "review";
    if (loaded.stage !== expected) return this.fail(cycle, turn, cycle.kind === "qa" ? "A execução terminou sem devolver o ciclo ao QA." : "A execução terminou com uma etapa incompatível com Revisão.");
    const reportPath = cycle.kind === "qa" ? await this.deps.cycles.previousReportPath({ cycleId: cycle.id, round: cycle.round + 1 }) : null;
    if (cycle.kind === "qa" && !reportPath) return this.fail(cycle, turn, "O relatório anterior do QA não foi encontrado.");
    const at = this.deps.now();
    const next = turnTransition(cycle, loaded.stage);
    const updated = await this.deps.cycles.transition({ cycleId: cycle.id, revision: cycle.revision, next: { state: next.state, stepRole: next.role, round: next.round, stepStartedAt: at, failure: null } });
    if (!updated) return;
    await this.deps.cycles.recordExecution({ cycleId: cycle.id, number: cycle.round, executeSessionId: cycle.executeSessionId!, executedAt: at });
    await this.deps.cycles.openRound({ cycleId: cycle.id, number: updated.round, reviewSessionId: updated.reviewSessionId, executeSessionId: updated.executeSessionId });
    logStageRead(this.deps.log, { cycle, role: "execute", sessionId: cycle.executeSessionId!, stage: loaded.stage, reportPath: null, at });
    await handoverReview(this.deps, { cycle: updated, reportPath, at });
  }

  private async plan(cycle: ReviewCycleRecord, at: Date) {
    const next = turnTransition(cycle, "plano");
    const updated = await this.deps.cycles.transition({ cycleId: cycle.id, revision: cycle.revision, next: { state: next.state, stepRole: next.role, round: next.round, stepStartedAt: at, failure: null } });
    if (!updated) return;
    logStageRead(this.deps.log, { cycle, role: cycle.stepRole, sessionId: cycle.reviewSessionId!, stage: "plano", reportPath: null, at });
    const content = qaProfile.prompts.qaExecutionPrompt({ folder: updated.tasksFolder, round: updated.round, date: at });
    await this.deps.messenger.send({ cycle: updated, role: "qa", sessionId: updated.reviewSessionId!, content, round: updated.round, startedAt: at });
  }

  private async blocked(input: { cycle: ReviewCycleRecord; turn: ReviewSessionTurn; reason: string | null; at: Date }) {
    const { cycle, turn, reason, at } = input;
    const next = turnTransition(cycle, "bloqueada");
    const failure = `O QA não conseguiu testar: ${reason ?? "motivo não informado"}`;
    const updated = await this.deps.cycles.transition({ cycleId: cycle.id, revision: cycle.revision, next: { state: next.state, stepRole: next.role, round: next.round, stepStartedAt: turn.lastTurnEndedAt, failure } });
    if (updated) {
      await recordReviewFailure({ notifications: this.deps.notifications, cycle, detail: failure });
      logStageRead(this.deps.log, { cycle, role: cycle.stepRole, sessionId: cycle.reviewSessionId!, stage: "bloqueada", reportPath: null, at });
    }
  }

  private fail(cycle: ReviewCycleRecord, turn: ReviewSessionTurn, reason: string) {
    const sessionId = cycle.stepRole === "execute" ? cycle.executeSessionId! : cycle.reviewSessionId!;
    return failReviewTurn({ cycles: this.deps.cycles, cycle, sessionId, reason, turnEndedAt: turn.lastTurnEndedAt!, at: this.deps.now(), log: this.deps.log });
  }
}
