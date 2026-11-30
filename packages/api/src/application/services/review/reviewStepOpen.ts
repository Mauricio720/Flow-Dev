import type { ReviewCycleWorkerDao } from "../../database/dao/reviewCycleWorkerDao";
import type { ReviewCycleRecord } from "../../database/dao/reviewCycleDao";
import type { CycleStepRole, ReviewRole } from "./reviewCycleTypes";
import type { AgentChoice } from "../../terminal/sessionAgentCatalog";
import type { SessionLauncher } from "../terminal/sessionLauncher";
import type { SessionLog } from "../terminal/sessionLog";
import { batchCaveatsPrompt, batchStartPrompt, caveatsPrompt, executeInitialPrompt, reviewInitialPrompt } from "./reviewPrompts";
import { elapsedMs, logReview } from "./reviewLog";
import { reviewOpenRequestKey } from "./reviewRequestKeys";
import type { ReviewStepFailure } from "./reviewStepFailure";
import { withDirectContract, type ReviewContractSource } from "./reviewDirectContract";
import { qaExecutionInitialPrompt, qaPlanningPrompt } from "./cycleProfiles/qaPrompts";
import { cycleProfile } from "./cycleProfiles/engineProfile";
import type { ReviewFixBatchDao } from "../../database/dao/reviewFixBatchDao";
import { fixDefaults, resolveBatchChoice } from "./reviewFixChoices";

const CURRENT_ROUND_OFFSET = 1;

export type ReviewStepOpenDeps = { cycles: Pick<ReviewCycleWorkerDao, "setSession" | "openRound" | "previousReportPath" | "roundVerdict">; batches?: Pick<ReviewFixBatchDao, "runningBatch" | "listLabels" | "replaceRunningBatchSession" | "setLabelSession">; launcher: Pick<SessionLauncher, "launch">; failure: Pick<ReviewStepFailure, "failOpen">; hostId: string; now: () => Date; log: SessionLog; contracts?: ReviewContractSource };
export type ReviewStepOpenInput = { cycle: ReviewCycleRecord; role: CycleStepRole; reportPath: string; prompt?: string; choice?: AgentChoice };

export class ReviewStepOpen {
  constructor(private readonly deps: ReviewStepOpenDeps) {}

  async open(input: ReviewStepOpenInput): Promise<string | null> {
    const { cycle, role } = input;
    const existingId = isReviewSessionRole(role) ? cycle.reviewSessionId : cycle.executeSessionId;
    if (existingId) return existingId;
    const stepStartedAt = this.deps.now();
    const launched = await this.launch(input);
    if (!launched) return null;
    const stored = await this.deps.cycles.setSession({ cycleId: cycle.id, role, sessionId: launched.session.id, stepStartedAt });
    if (!stored) return null;
    if (role === "execute" || stored.round > 1) await this.recordRound(stored);
    this.logOpened(stored, role, stepStartedAt);
    return launched.session.id;
  }

  async openMissing(cycle: ReviewCycleRecord): Promise<string | null> {
    const role = cycle.stepRole;
    if (role === "review") return this.open({ cycle, role, reportPath: "" });
    if (role === "qa_plan") return this.open({ cycle, role, reportPath: "", prompt: qaPlanningPrompt({ folder: cycle.tasksFolder }) });
    if (role === "qa") return cycle.reviewSessionId;
    const reportPath = await this.deps.cycles.previousReportPath({ cycleId: cycle.id, round: cycle.round + CURRENT_ROUND_OFFSET });
    if (!reportPath) return null;
    if (cycle.kind === "qa") return this.open({ cycle, role, reportPath, prompt: qaExecutionInitialPrompt({ folder: cycle.tasksFolder, reportPath }) });
    const verdict = await this.deps.cycles.roundVerdict({ cycleId: cycle.id, number: cycle.round });
    const batch = await this.deps.batches?.runningBatch(cycle.id);
    if (batch && this.deps.batches) {
      return this.openMissingBatch({ cycle, batch, reportPath, verdict });
    }
    const prompt = verdict === "caveats" ? caveatsPrompt({ folder: cycle.tasksFolder, reportPath, basis: cycle.basis }) : undefined;
    return this.open({ cycle, role, reportPath, prompt });
  }

  private async openMissingBatch(input: { cycle: ReviewCycleRecord; batch: NonNullable<Awaited<ReturnType<ReviewFixBatchDao["runningBatch"]>>>; reportPath: string; verdict: Awaited<ReturnType<ReviewCycleWorkerDao["roundVerdict"]>> }) {
    const { cycle, batch, reportPath, verdict } = input;
    const batches = this.deps.batches!;
    const labels = await batches.listLabels(cycle.id);
    const label = labels.find((item) => item.label === batch.label);
    const fixes = fixDefaults({ lastCycle: { executor: cycle.executor }, labels });
    const prompt = verdict === "caveats" ? batchCaveatsPrompt({ reportPath, batchNumber: batch.number ?? 1 }) : batchStartPrompt({ reportPath, batchNumber: batch.number ?? 1 });
    const sessionId = await this.open({ cycle, role: "execute", reportPath, prompt, choice: resolveBatchChoice({ label: batch.label, fixes }) });
    if (!sessionId) return null;
    await batches.replaceRunningBatchSession({ cycleId: cycle.id, batchId: batch.id, sessionId, at: this.deps.now() });
    await batches.setLabelSession({ cycleId: cycle.id, label: batch.label, sessionId });
    return sessionId;
  }

  private async launch(input: ReviewStepOpenInput) {
    try {
      return await this.deps.launcher.launch(await this.launchInput(input));
    } catch (error) {
      await this.deps.failure.failOpen({ cycle: input.cycle, role: input.role, error, at: this.deps.now() });
      return null;
    }
  }

  private async launchInput(input: ReviewStepOpenInput) {
    const { cycle, role } = input;
    const reviewerRole = isReviewSessionRole(role);
    const choice = input.choice ?? (reviewerRole ? cycle.reviewer : cycle.executor);
    const base = input.prompt ?? (reviewerRole ? reviewInitialPrompt({ folder: cycle.tasksFolder, partial: cycle.partial, basis: cycle.basis }) : executeInitialPrompt({ folder: cycle.tasksFolder, reportPath: input.reportPath, basis: cycle.basis }));
    const prompt = reviewerRole && cycle.kind === "review" ? await withDirectContract({ contracts: this.deps.contracts, cycle, role: "review", content: base }) : base;
    const purpose = cycleProfile(cycle).roles[role]?.purpose;
    if (!purpose) throw new Error(`Invalid role ${role} for ${cycle.kind}`);
    return { actorId: cycle.startedBy, taskId: cycle.taskId, projectId: cycle.projectId, requestKey: reviewOpenRequestKey({ cycleId: cycle.id, role, attempt: cycle.attempt }), purpose, reviewCycleId: cycle.id, choice, prompt };
  }

  private recordRound(cycle: ReviewCycleRecord) {
    return this.deps.cycles.openRound({ cycleId: cycle.id, number: cycle.round, reviewSessionId: cycle.reviewSessionId, executeSessionId: cycle.executeSessionId });
  }

  private logOpened(cycle: ReviewCycleRecord, role: CycleStepRole, startedAt: Date) {
    const sessionId = isReviewSessionRole(role) ? cycle.reviewSessionId : cycle.executeSessionId;
    logReview(this.deps.log, "step_opened", { cycleId: cycle.id, taskId: cycle.taskId, kind: cycle.kind, round: cycle.round, role, sessionId, durationMs: elapsedMs(startedAt, this.deps.now()) });
  }
}

function isReviewSessionRole(role: CycleStepRole): role is ReviewRole | "qa_plan" | "qa" {
  return role !== "execute";
}
