import type { ReviewCycleWorkerDao, ReviewSessionTurn } from "../../database/dao/reviewCycleWorkerDao";
import type { ReviewCycleRecord } from "../../database/dao/reviewCycleDao";
import type { CycleStepRole } from "./reviewCycleTypes";
import type { ReviewMessenger } from "./reviewMessenger";
import { batchCaveatsPrompt, caveatsPrompt } from "./reviewPrompts";
import { cycleAction, cycleCaveatsPrompt, replacementPrompt } from "./cycleProfiles/engineProfile";
import { retryPrompt } from "./reviewRetryPrompt";
import type { ReviewStepOpen } from "./reviewStepOpen";
import type { ReviewFixBatchDao } from "../../database/dao/reviewFixBatchDao";
import { retryBatch } from "./reviewStepBatchRetry";
import type { ReviewFixBatches } from "./reviewFixBatches";
import { WHOLE_REPORT_LABEL } from "./reviewFixChoices";

const CURRENT_ROUND_OFFSET = 1;
const FIRST_ROUND = 1;
const NO_NEW_ATTEMPT = 0;
const NEW_ATTEMPT = 1;
const APPROVED_STATE = "approved";

export type ReviewStepActionsDeps = { cycles: Pick<ReviewCycleWorkerDao, "transition" | "previousReportPath" | "sessionTurn" | "roundVerdict" | "roundReviewReport">; batches: ReviewFixBatchDao; fixes: Pick<ReviewFixBatches, "plan" | "start">; open: Pick<ReviewStepOpen, "open">; messenger: Pick<ReviewMessenger, "send">; finish: (cycle: ReviewCycleRecord, at: Date) => Promise<void>; now: () => Date };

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
    const role = cycle.stepRole;
    const needsReport = role === "execute" || (cycle.kind === "qa" && role === "qa" && cycle.round > FIRST_ROUND);
    const reportPath = needsReport ? await this.latestReport(cycle) : null;
    if (needsReport && !reportPath) return;
    const sessionId = role === "execute" ? cycle.executeSessionId : cycle.reviewSessionId;
    const replace = needsReplacement(sessionId, sessionId ? await this.deps.cycles.sessionTurn(sessionId) : null);
    const at = this.deps.now();
    const next = cycleAction(cycle, "retry");
    const cleared = role === "execute" ? { executeSessionId: null } : { reviewSessionId: null };
    const attempt = cycle.attempt + (replace ? NEW_ATTEMPT : NO_NEW_ATTEMPT);
    const updated = await this.deps.cycles.transition({ cycleId: cycle.id, revision: cycle.revision, next: { state: next.state, stepRole: next.role, round: next.round, stepStartedAt: at, failure: null, attempt, ...(replace ? cleared : {}) } });
    if (!updated) return;
    const batch = role === "execute" && updated.kind === "review" ? await this.deps.batches.runningBatch(cycle.id) : null;
    const verdict = await this.deps.cycles.roundVerdict({ cycleId: cycle.id, number: cycle.round });
    if (batch) return retryBatch({ cycle: updated, batch, reportPath: reportPath!, verdict, sessionId, replace, at, batches: this.deps.batches, open: this.deps.open, messenger: this.deps.messenger });
    if (replace) return void await this.deps.open.open({ cycle: updated, role, reportPath: reportPath ?? "", prompt: replacementPrompt({ cycle: updated, role, reportPath, date: at }) });
    if (sessionId) await this.sendRetry({ cycle: updated, role, sessionId, reportPath, verdict, at });
  }

  private async sendRetry(input: { cycle: ReviewCycleRecord; role: CycleStepRole; sessionId: string; reportPath: string | null; verdict: import("./reviewCycleTypes").ReviewVerdict | null; at: Date }) {
    const { cycle, role, sessionId, reportPath, verdict, at } = input;
    const content = retryPrompt({ cycle, role, reportPath, verdict, date: at });
    await this.deps.messenger.send({ cycle, role, sessionId, content, round: cycle.round, startedAt: at });
  }
}

function needsReplacement(sessionId: string | null, turn: ReviewSessionTurn | null) {
  return !sessionId || !turn || turn.status === "ended" || turn.status === "launch_failed" || turn.accountChanged;
}
