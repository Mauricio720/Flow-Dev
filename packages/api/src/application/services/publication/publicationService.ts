import type { PublicationDao, PublicationRecord } from "../../database/dao/publicationDao";
import type { AgentChoice } from "../../terminal/sessionAgentCatalog";
import type { CheckoutBranchPreparer } from "../../worktrees/checkoutBranchPreparer";
import type { BranchOriginReader } from "../../worktrees/branchOrigin";
import type { SessionLauncher } from "../terminal/sessionLauncher";
import { TaskError } from "../tasks/taskErrors";
import { publicationBranch } from "./publicationDefaults";
import { launchPublication } from "./publicationLaunch";
import { publicationView } from "./publicationView";
import type { PublicationStageLoader } from "./publicationStageLoader";
import { checkPublicationStart, requireValidBase } from "./publicationStartChecks";
import type { PublicationStage, PublicationView } from "./publicationTypes";
import type { PublicationFinishedEvent } from "./publicationLog";
import type { PublicationBlockReason } from "./publicationRules";
import type { WorkNotificationRecorder } from "../notifications/workNotificationRecorder";
import type { WorkMachineClaims } from "../machines/workMachineClaims";
import type { PublicationBaseCheck } from "./publicationBaseCheck";

export type PublicationStartInput = { taskId: string; projectId: string; actorId: string; requestKey: string; baseBranch: string; choice: AgentChoice };
export type PublicationServiceDeps = { stageLoader: PublicationStageLoader; publications: PublicationDao; branches: CheckoutBranchPreparer; origins: BranchOriginReader; launcher: Pick<SessionLauncher, "launch">; hasActiveSessionAtPath: (path: string) => Promise<boolean>; logStarted: (event: { publicationId: string; taskId: string; sessionId: string | null; agent: string; branchCreated: boolean }) => void; logFinished: (event: PublicationFinishedEvent) => void; hostId: string; machineClaims: WorkMachineClaims; now: () => Date; notifications?: WorkNotificationRecorder; baseCheck?: Pick<PublicationBaseCheck, "check"> };

export class PublicationService {
  constructor(private readonly deps: PublicationServiceDeps) {}

  stage(input: { taskId: string; projectId: string }): Promise<PublicationStage> {
    return this.deps.stageLoader.load(input);
  }

  async start(input: PublicationStartInput): Promise<PublicationView> {
    const existing = await this.deps.publications.findByRequestKey({ startedBy: input.actorId, requestKey: input.requestKey });
    if (existing) return this.view(existing, input);
    return this.deps.machineClaims.during({ taskId: input.taskId, hostId: this.deps.hostId, actorId: input.actorId }, () => this.startClaimed(input));
  }

  private async startClaimed(input: PublicationStartInput): Promise<PublicationView> {
    const task = await this.deps.stageLoader.taskContext(input);
    if (!task?.issueNumber) throw new TaskError("task_unavailable");
    const stage = await this.requireAvailable(input);
    const branch = publicationBranch(task.issueNumber);
    await requireValidBase({ baseBranch: input.baseBranch, branch, checkoutRoot: task.checkoutRoot, origins: this.deps.origins });
    const baseCheck = await this.deps.baseCheck?.check({ taskId: input.taskId, projectId: input.projectId, actorId: input.actorId, baseBranch: input.baseBranch });
    if (task.mode === "worktree" && baseCheck?.result === "conflict") throw new TaskError("publication_base_conflict", { files: baseCheck.files.map((file) => file.path).join("\n") });
    if (task.mode === "worktree" && baseCheck?.result === "unavailable") throw new TaskError("publication_base_unavailable");
    const branchResult = await checkPublicationStart({ task, branch, branches: this.deps.branches, hasActiveSessionAtPath: this.deps.hasActiveSessionAtPath });
    const record = await this.insert(input, stage.defaults.reference, branch);
    if (record === "conflict") throw unavailable("publishing");
    return launchPublication({ record, task, actorId: input.actorId, requestKey: input.requestKey, choice: input.choice, launcher: this.deps.launcher, publications: this.deps.publications, log: this.deps.logStarted, logFinished: this.deps.logFinished, branchCreated: branchResult.branchCreated, now: this.deps.now, notifications: this.deps.notifications });
  }

  private async requireAvailable(input: PublicationStartInput) {
    const stage = await this.stage(input);
    if (!stage.available) throw unavailable(stage.blockReason ?? "review_not_approved");
    return stage;
  }

  private insert(input: PublicationStartInput, reference: "closes" | "refs", branch: string): Promise<PublicationRecord | "conflict"> {
    return this.deps.publications.insertPublishing({ taskId: input.taskId, projectId: input.projectId, hostId: this.deps.hostId, startedBy: input.actorId, requestKey: input.requestKey, agent: input.choice.agent, model: input.choice.model, effort: input.choice.effort, branch, baseBranch: input.baseBranch, issueReference: reference });
  }

  private view(record: PublicationRecord, input: PublicationStartInput) {
    return this.deps.stageLoader.taskContext(input).then((task) => task ? publicationView(record, task.repository)! : Promise.reject(new TaskError("task_unavailable")));
  }
}

function unavailable(blockReason: PublicationBlockReason) {
  return new TaskError("publication_unavailable", { blockReason });
}
