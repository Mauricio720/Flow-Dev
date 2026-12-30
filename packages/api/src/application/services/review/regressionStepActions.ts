import type { ReviewCycleRecord } from "../../database/dao/reviewCycleDao";
import type { ReviewCycleWorkerDao } from "../../database/dao/reviewCycleWorkerDao";
import type { ReviewStepOpen } from "./reviewStepOpen";
import type { ReviewMessenger } from "./reviewMessenger";
import type { WorkCodeService } from "../worktrees/workCodeService";
import type { WorkBaseService } from "../worktrees/workBaseService";
import { cycleAction } from "./cycleProfiles/engineProfile";
import { regressionProfile } from "./cycleProfiles/regressionProfile";
import type { SessionLog } from "../terminal/sessionLog";
import { logReview } from "./reviewLog";
import { blockRound } from "./regressionIntegrationStep";
import { needsReplacement } from "./sessionReplacement";

const NEXT_ROUND_OFFSET = 1;
const NEXT_ATTEMPT_OFFSET = 1;
export type RegressionStepActionsDeps = { cycles: Pick<ReviewCycleWorkerDao, "roundReviewReport" | "previousReportPath" | "sessionTurn" | "transition" | "openRound">; open: Pick<ReviewStepOpen, "open">; messenger: Pick<ReviewMessenger, "send">; code: Pick<WorkCodeService, "current">; base: Pick<WorkBaseService, "integrate">; finish: (cycle: ReviewCycleRecord, at: Date) => Promise<void>; now: () => Date; log: SessionLog };

export class RegressionStepActions {
  constructor(private readonly deps: RegressionStepActionsDeps) {}

  async run(cycle: ReviewCycleRecord, action: "accept" | "fix" | "retry") {
    if (action === "accept") return this.accept(cycle);
    if (action === "fix") return this.fix(cycle);
    return this.retry(cycle);
  }

  private async accept(cycle: ReviewCycleRecord) {
    const at = this.deps.now();
    const next = cycleAction(cycle, "accept");
    const codeTree = await this.deps.code.current({ taskId: cycle.taskId, projectId: cycle.projectId });
    const updated = await this.deps.cycles.transition({ cycleId: cycle.id, revision: cycle.revision, next: { state: next.state, stepRole: next.role, round: next.round, stepStartedAt: null, codeTree, endedBy: cycle.pendingBy, endedAt: at, failure: null } });
    if (!updated) return;
    logReview(this.deps.log, "cycle_accepted", { cycleId: cycle.id, taskId: cycle.taskId, kind: "regression", round: cycle.round, role: cycle.stepRole, actorId: cycle.pendingBy!, previousState: cycle.state, acceptedAt: at.toISOString() });
    if (cycle.state !== "approved" && cycle.state !== "accepted") await this.deps.finish(updated, at);
  }

  private async fix(cycle: ReviewCycleRecord) {
    const report = await this.deps.cycles.roundReviewReport({ cycleId: cycle.id, number: cycle.round });
    if (!report) return;
    const at = this.deps.now();
    const next = cycleAction(cycle, "fix");
    const updated = await this.deps.cycles.transition({ cycleId: cycle.id, revision: cycle.revision, next: { state: next.state, stepRole: next.role, round: next.round, stepStartedAt: at, failure: null } });
    if (!updated) return;
    const prompt = regressionProfile.prompts.regressionFixPrompt({ folder: updated.tasksFolder, reportPath: report.reportPath });
    if (!updated.executeSessionId) return void await this.deps.open.open({ cycle: updated, role: "execute", reportPath: report.reportPath, prompt });
    await this.deps.messenger.send({ cycle: updated, role: "execute", sessionId: updated.executeSessionId, content: prompt, round: updated.round, startedAt: at });
  }

  private async retry(cycle: ReviewCycleRecord) {
    const reportPath = cycle.stepRole === "execute" ? await this.deps.cycles.previousReportPath({ cycleId: cycle.id, round: cycle.round + NEXT_ROUND_OFFSET }) : null;
    if (cycle.stepRole === "execute" && !reportPath) return;
    const sessionId = cycle.stepRole === "execute" ? cycle.executeSessionId : cycle.reviewSessionId;
    const turn = sessionId ? await this.deps.cycles.sessionTurn(sessionId) : null;
    const replace = needsReplacement(sessionId, turn);
    const at = this.deps.now();
    const next = cycleAction(cycle, "retry");
    const integrated = cycle.stepRole === "execute" ? null : await this.deps.base.integrate({ taskId: cycle.taskId, projectId: cycle.projectId, cycleId: cycle.id, round: cycle.round, actorId: cycle.startedBy });
    if (integrated && integrated.kind !== "ready") return void await blockRound({ cycle, cycles: this.deps.cycles, open: this.deps.open, messenger: this.deps.messenger, now: this.deps.now }, integrated, { replaceRegression: replace });
    const codeTree = integrated?.codeTree;
    const updated = await this.deps.cycles.transition({ cycleId: cycle.id, revision: cycle.revision, next: { state: next.state, stepRole: next.role, round: next.round, stepStartedAt: at, failure: null, attempt: cycle.attempt + NEXT_ATTEMPT_OFFSET, ...(codeTree !== undefined ? { codeTree } : {}), ...(replace ? cycle.stepRole === "execute" ? { executeSessionId: null } : { reviewSessionId: null } : {}) } });
    if (!updated) return;
    const content = cycle.stepRole === "execute" ? regressionProfile.prompts.regressionFixPrompt({ folder: updated.tasksFolder, reportPath: reportPath! }) : regressionProfile.prompts.regressionRunPrompt({ folder: updated.tasksFolder, round: updated.round, date: at });
    if (replace || !sessionId) return void await this.deps.open.open({ cycle: updated, role: updated.stepRole, reportPath: reportPath ?? "", prompt: content });
    await this.deps.messenger.send({ cycle: updated, role: updated.stepRole, sessionId, content, round: updated.round, startedAt: at });
  }
}
