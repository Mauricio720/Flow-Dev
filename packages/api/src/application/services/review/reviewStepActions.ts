import type { ReviewCycleWorkerDao } from "../../database/dao/reviewCycleWorkerDao";
import type { ReviewCycleRecord } from "../../database/dao/reviewCycleDao";
import type { ReviewMessenger } from "./reviewMessenger";
import { batchCaveatsPrompt, caveatsPrompt } from "./reviewPrompts";
import { cycleAction, cycleCaveatsPrompt } from "./cycleProfiles/engineProfile";
import type { ReviewStepOpen } from "./reviewStepOpen";
import type { ReviewFixBatchDao } from "../../database/dao/reviewFixBatchDao";
import type { ReviewFixBatches } from "./reviewFixBatches";
import { WHOLE_REPORT_LABEL } from "./reviewFixChoices";
import type { RegressionStepActions } from "./regressionStepActions";
import { retryReviewCycle } from "./reviewStepRetry";

const CURRENT_ROUND_OFFSET = 1;
const APPROVED_STATE = "approved";

export type ReviewStepActionsDeps = { cycles: Pick<ReviewCycleWorkerDao, "transition" | "previousReportPath" | "sessionTurn" | "roundVerdict" | "roundReviewReport">; batches: ReviewFixBatchDao; fixes: Pick<ReviewFixBatches, "plan" | "start">; open: Pick<ReviewStepOpen, "open">; messenger: Pick<ReviewMessenger, "send">; finish: (cycle: ReviewCycleRecord, at: Date) => Promise<void>; now: () => Date; regression?: Pick<RegressionStepActions, "run"> };

export class ReviewStepActions {
  constructor(private readonly deps: ReviewStepActionsDeps) {}

  async run(cycle: ReviewCycleRecord) {
    const action = cycle.pendingAction;
    if (action === "stop") return this.stop(cycle);
    if (action === "retry") return this.retry(cycle);
    if (action === "accept") return this.accept(cycle);
    if (action === "fix") return this.fix(cycle);
  }

  private latestReport(cycle: ReviewCycleRecord) {
    return this.deps.cycles.previousReportPath({ cycleId: cycle.id, round: cycle.round + CURRENT_ROUND_OFFSET });
  }

  private async stop(cycle: ReviewCycleRecord) {
    const at = this.deps.now();
    const next = cycleAction(cycle, "stop");
    const updated = await this.deps.cycles.transition({ cycleId: cycle.id, revision: cycle.revision, next: { state: next.state, stepRole: next.role, round: next.round, stepStartedAt: null, endedBy: cycle.pendingBy, endedAt: at, failure: null } });
    if (updated) await this.deps.finish(updated, at);
  }

  private async accept(cycle: ReviewCycleRecord) {
    if (cycle.kind === "regression") return this.deps.regression?.run(cycle, "accept");
    const at = this.deps.now();
    const next = cycleAction(cycle, "accept");
    const updated = await this.deps.cycles.transition({ cycleId: cycle.id, revision: cycle.revision, next: { state: next.state, stepRole: next.role, round: next.round, stepStartedAt: null, endedBy: cycle.pendingBy, endedAt: at, failure: null } });
    if (updated && cycle.state !== APPROVED_STATE) await this.deps.finish(updated, at);
  }

  private async fixQa(cycle: ReviewCycleRecord) {
    const reportPath = await this.latestReport(cycle);
    if (!reportPath) return;
    const at = this.deps.now();
    const next = cycleAction(cycle, "fix");
    const updated = await this.deps.cycles.transition({ cycleId: cycle.id, revision: cycle.revision, next: { state: next.state, stepRole: next.role, round: next.round, stepStartedAt: at, failure: null } });
    if (updated) await this.continueLegacyCaveats(updated, reportPath, at);
  }

  private async fix(cycle: ReviewCycleRecord) {
    if (cycle.kind === "regression") return this.deps.regression?.run(cycle, "fix");
    if (cycle.kind === "qa") return this.fixQa(cycle);
    const report = await this.deps.cycles.roundReviewReport({ cycleId: cycle.id, number: cycle.round });
    if (!report) return;
    const at = this.deps.now();
    const next = cycleAction(cycle, "fix");
    const updated = await this.deps.cycles.transition({ cycleId: cycle.id, revision: cycle.revision, next: { state: next.state, stepRole: next.role, round: next.round, stepStartedAt: at, failure: null } });
    if (!updated) return;
    const plan = await this.deps.fixes.plan({ cycle: updated, round: updated.round, reportVersionId: report.reportVersionId, mode: "caveats" });
    const batch = plan.batches[0];
    if (!batch) return this.continueLegacyCaveats(updated, report.reportPath, at);
    const prompt = batch.label === WHOLE_REPORT_LABEL ? caveatsPrompt({ folder: updated.tasksFolder, reportPath: report.reportPath, basis: updated.basis }) : batchCaveatsPrompt({ reportPath: report.reportPath, batchNumber: batch.number! });
    await this.deps.fixes.start({ cycle: updated, batch, prompt });
  }

  private async continueLegacyCaveats(cycle: ReviewCycleRecord, reportPath: string, at: Date) {
    const prompt = cycleCaveatsPrompt(cycle, reportPath);
    if (!cycle.executeSessionId) return void await this.deps.open.open({ cycle, role: "execute", reportPath, prompt });
    await this.deps.messenger.send({ cycle, role: "execute", sessionId: cycle.executeSessionId, content: prompt, round: cycle.round, startedAt: at });
  }

  private async retry(cycle: ReviewCycleRecord) {
    if (cycle.kind === "regression") return this.deps.regression?.run(cycle, "retry");
    return retryReviewCycle({ cycle, cycles: this.deps.cycles, batches: this.deps.batches, fixes: this.deps.fixes, open: this.deps.open, messenger: this.deps.messenger, now: this.deps.now });
  }
}
