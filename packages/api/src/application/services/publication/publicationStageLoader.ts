import type { ExecutionReviewDao } from "../../database/dao/executionReviewDao";
import type { PublicationDao } from "../../database/dao/publicationDao";
import type { ReviewCycleDao } from "../../database/dao/reviewCycleDao";
import type { TerminalExecutionDao } from "../../database/dao/terminalExecutionDao";
import type { WorktreeChoiceDao } from "../../database/dao/worktreeChoiceDao";
import type { AgentChoice } from "../../terminal/sessionAgentCatalog";
import type { BranchOriginReader } from "../../worktrees/branchOrigin";
import type { CheckoutBranchPreparer } from "../../worktrees/checkoutBranchPreparer";
import { publicationBranch, defaultChoice, issueReference } from "./publicationDefaults";
import { isSessionBusy, publicationBlockReason, type RegressionEligibility } from "./publicationRules";
import { publicationView } from "./publicationView";
import type { PublicationStage } from "./publicationTypes";
import { regressionCodeSituation } from "../review/regressionCycleView";
import type { WorkCodeService } from "../worktrees/workCodeService";
import type { WorktreeRemovalService } from "../worktrees/worktreeRemovalService";
import { publicationWorktreeBlock } from "./publicationWorktreeBlock";
import type { MapSituationSource } from "../map-reconciliation/mapReconciliationReader";
import type { MapReconciliationSituation } from "../map-reconciliation/reconciliationTypes";
import type { BaseIntegrationDao } from "../../database/dao/baseIntegrationDao";
import { publicationBaseView, shownBaseRecord } from "./publicationBaseView";

export type StageTask = { issueNumber: number | null; issue: { title: string; body: string } | null; repository: { owner: string; name: string }; checkoutRoot: string | null; checkoutPath: string | null; mode: "worktree" | "checkout" | null };
export type PublicationStageLoaderDeps = { task(input: { taskId: string; projectId: string }): Promise<StageTask | null>; publications: Pick<PublicationDao, "latestForTask" | "lastOpenedForTask">; reviews: Pick<ReviewCycleDao, "findLatest" | "findLatestByKind">; code: Pick<WorkCodeService, "current">; executionReviews: Pick<ExecutionReviewDao, "findLatestForTask">; sessions: Pick<TerminalExecutionDao, "sessionsOf">; choices: Pick<WorktreeChoiceDao, "state">; origins: BranchOriginReader; branches: CheckoutBranchPreparer; removal: Pick<WorktreeRemovalService, "blockReason">; integrations?: Pick<BaseIntegrationDao, "latest">; maps?: MapSituationSource };

export class PublicationStageLoader {
  constructor(private readonly deps: PublicationStageLoaderDeps) {}

  taskContext(input: { taskId: string; projectId: string }) {
    return this.deps.task(input);
  }

  async load(input: { taskId: string; projectId: string }): Promise<PublicationStage> {
    const [task, latestCycle, executionReview, sessions, worktree, latest, lastOpened, baseCheck] = await Promise.all([
      this.deps.task(input), this.deps.reviews.findLatest(input.taskId), this.deps.executionReviews.findLatestForTask(input.taskId), this.deps.sessions.sessionsOf(input.taskId), this.deps.choices.state(input.taskId),
      this.deps.publications.latestForTask(input.taskId), this.deps.publications.lastOpenedForTask(input.taskId), this.baseCheckOf(input.taskId),
    ]);
    if (!task) throw new Error("Publication task context unavailable");
    const regression = await this.regressionOf(input.taskId);
    const map = await this.deps.maps?.situation(input) ?? null;
    const stage = await this.build({ task, latestCycle, executionReview, regression, map, sessions, worktree, latest, lastOpened });
    return { ...stage, worktree: await publicationWorktreeBlock({ taskId: input.taskId, task, state: worktree, removal: this.deps.removal }), baseCheck: publicationBaseView(baseCheck, task.mode === "worktree") };
  }

  private async baseCheckOf(taskId: string) {
    const [publication, opened] = await Promise.all([this.deps.integrations?.latest({ taskId, moment: "publication" }) ?? null, this.deps.integrations?.latest({ taskId, moment: "opened" }) ?? null]);
    return shownBaseRecord(publication, opened);
  }

  private async regressionOf(taskId: string): Promise<RegressionEligibility | null> {
    const cycle = await this.deps.reviews.findLatestByKind(taskId, "regression");
    return cycle ? { state: cycle.state, code: await regressionCodeSituation(this.deps.code, cycle) } : null;
  }

  private async build(input: { task: StageTask; regression: RegressionEligibility | null; map: MapReconciliationSituation | null; latestCycle: Awaited<ReturnType<ReviewCycleDao["findLatest"]>>; executionReview: Awaited<ReturnType<ExecutionReviewDao["findLatestForTask"]>>; sessions: Awaited<ReturnType<TerminalExecutionDao["sessionsOf"]>>; worktree: Awaited<ReturnType<WorktreeChoiceDao["state"]>>; latest: Awaited<ReturnType<PublicationDao["latestForTask"]>>; lastOpened: Awaited<ReturnType<PublicationDao["lastOpenedForTask"]>> }): Promise<PublicationStage> {
    const branch = publicationBranch(input.task.issueNumber ?? 0);
    const plan = input.task.mode === "checkout" && input.task.checkoutPath ? await this.deps.branches.inspect({ path: input.task.checkoutPath, branch }) : null;
    const baseBranch = (plan?.kind === "create" && plan.from) || (input.task.checkoutRoot ? await this.deps.origins.defaultBase({ checkoutRoot: input.task.checkoutRoot, branch }) : null);
    const latestCycle = input.latestCycle ? { state: input.latestCycle.state, partial: input.latestCycle.partial } : null;
    const blockReason = publicationBlockReason({ hasIssue: input.task.issueNumber !== null, workClosed: input.worktree.removedAt !== null, publishing: input.latest?.state === "publishing", sessionBusy: input.sessions.some((session) => isSessionBusy(session.status)), latestCycle, executionReview: input.executionReview ? { state: input.executionReview.state } : null, regression: input.regression, mapReconciliation: input.map?.state });
    return { available: blockReason === null, blockReason, mapPendingTargets: input.map?.pendingTargets ?? 0, defaults: { branch, baseBranch: baseBranch ?? "", createsBranchFrom: plan?.kind === "create" ? plan.from : null, reference: issueReference(latestCycle), choice: defaultChoice(input.latest ? choiceOf(input.latest) : null) }, latest: publicationView(input.latest, input.task.repository), lastOpenedUrl: input.lastOpened?.prUrl ?? null, worktree: null, baseCheck: null };
  }
}

function choiceOf(record: NonNullable<Awaited<ReturnType<PublicationDao["latestForTask"]>>>): AgentChoice {
  return { agent: record.agent, model: record.model, effort: record.effort };
}
