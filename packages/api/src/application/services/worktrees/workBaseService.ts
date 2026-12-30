import type { BaseIntegrationDao, BaseIntegrationMoment, BaseIntegrationRecord, ConflictingPullRequest } from "../../database/dao/baseIntegrationDao";
import type { BaseCheck, BaseIntegrator, BaseTarget } from "../../worktrees/baseIntegrator";
import type { BranchOriginReader } from "../../worktrees/branchOrigin";
import type { WorkCodeService } from "./workCodeService";
import type { BaseIntegrationLog } from "./baseIntegrationLog";
import type { PullRequestConflicts } from "./pullRequestConflicts";
import { workBaseTarget, workBranchOf, type WorkBaseTask, type WorkBaseTaskReader } from "./workBaseTarget";
import { chosenBaseBranch } from "./workBaseBranch";
import { WorkBaseRecorder, detectedFiles } from "./workBaseRecorder";
import { WorkBaseIntegrationRun } from "./workBaseIntegrationRun";
import { unrestoredFailure } from "./restoreFailure";

const INTERRUPTED_AND_RESTORED = "A integração foi interrompida e restaurada.";
const INTERRUPTED = "A integração foi interrompida.";

export type WorkBaseScope = { taskId: string; projectId: string };
export type WorkIntegration = { kind: "ready"; codeTree: string | null } | { kind: "conflict"; integration: BaseIntegrationRecord; issueNumber: number } | { kind: "refused"; integration: BaseIntegrationRecord; reason: string };
export type WorkIntegrationInput = WorkBaseScope & { cycleId: string; round: number; actorId?: string };

export type WorkBaseServiceDeps = { tasks: WorkBaseTaskReader; origins: BranchOriginReader; integrator: BaseIntegrator; integrations: BaseIntegrationDao; code: Pick<WorkCodeService, "current">; now?: () => Date; log?: BaseIntegrationLog; pullRequests?: Pick<PullRequestConflicts, "read"> };

export class WorkBaseService {
  private readonly recorder: WorkBaseRecorder;
  private readonly now: () => Date;

  constructor(private readonly deps: WorkBaseServiceDeps) {
    this.now = deps.now ?? (() => new Date());
    this.recorder = new WorkBaseRecorder(deps.integrations, this.now, deps.log);
  }

  async check(input: WorkBaseScope & { moment: BaseIntegrationMoment; baseBranch?: string; publicationId?: string; actorId?: string }): Promise<BaseIntegrationRecord | null> {
    const task = await this.deps.tasks(input);
    const target = task ? await this.target(task, input.taskId, input.baseBranch) : null;
    if (!task || !target) return null;
    const startedAt = this.now();
    const record = await this.recorder.checked({ ...input, startedAt }, target, outcomeOf(await this.deps.integrator.check(target)));
    const pullRequests = record ? await this.pullRequestsOf(task, target, input.actorId) : undefined;
    return record && pullRequests !== undefined ? this.attach(record, pullRequests) : record;
  }

  async integrate(input: WorkIntegrationInput): Promise<WorkIntegration> {
    const stuck = await this.recover(input);
    if (stuck) return stuck;
    const task = await this.deps.tasks(input);
    const target = task ? await this.target(task, input.taskId) : null;
    if (!task || !target) return { kind: "ready", codeTree: await this.deps.code.current(input) };
    const startedAt = this.now();
    const checked = await this.deps.integrator.check(target);
    const pullRequests = checked.kind === "unavailable" ? undefined : await this.pullRequestsOf(task, target, input.actorId);
    const run = new WorkBaseIntegrationRun({ integrator: this.deps.integrator, integrations: this.deps.integrations, recorder: this.recorder, code: this.deps.code, log: this.deps.log, input: { ...input, startedAt }, target, pullRequests });
    if (task.mode !== "worktree" || checked.kind === "current" || checked.kind === "unavailable") return run.report(outcomeOf(checked));
    return run.apply(checked.baseSha, task.issueNumber!);
  }

  private async pullRequestsOf(task: WorkBaseTask, target: BaseTarget, actorId?: string) {
    if (!actorId || task.mode !== "worktree" || !this.deps.pullRequests) return undefined;
    return this.deps.pullRequests.read({ actorId, checkoutRoot: target.checkoutRoot, path: target.path, repository: { owner: task.repository.owner, name: task.repository.name }, baseBranch: target.baseBranch, workBranch: target.branch });
  }

  private async attach(record: BaseIntegrationRecord, pullRequests: ConflictingPullRequest[] | null) {
    await this.deps.integrations.setPullRequests({ id: record.id, pullRequests });
    return { ...record, pullRequests };
  }

  private async recover(scope: WorkBaseScope): Promise<WorkIntegration | null> {
    const open = await this.deps.integrations.openForTask(scope.taskId);
    if (open?.result !== "resolving") return null;
    const restored = await this.restoreInterrupted(scope, open);
    const failure = restored ? INTERRUPTED_AND_RESTORED : unrestoredFailure(INTERRUPTED, open.id);
    const integration = await this.recorder.finish(open, { result: "failed", failure });
    return restored ? null : { kind: "refused", integration, reason: failure };
  }

  private async restoreInterrupted(scope: WorkBaseScope, open: BaseIntegrationRecord) {
    const task = await this.deps.tasks(scope);
    const target = task ? await this.target(task, scope.taskId, open.baseBranch) : null;
    return Boolean(target && await this.deps.integrator.restore({ ...target, id: open.id, baseSha: open.baseSha ?? "", files: open.files.map((file) => file.path) }));
  }

  private async target(task: WorkBaseTask, taskId: string, requestedBase?: string): Promise<BaseTarget | null> {
    if (!task.checkoutRoot || !task.issueNumber) return null;
    const baseBranch = requestedBase ?? await chosenBaseBranch({ origins: this.deps.origins, integrations: this.deps.integrations, checkoutRoot: task.checkoutRoot, branch: workBranchOf(task.issueNumber), taskId });
    return workBaseTarget(task, baseBranch);
  }
}

function outcomeOf(checked: BaseCheck) {
  const result = checked.kind === "mergeable" ? "current" : checked.kind;
  return { result, failure: checked.kind === "unavailable" ? checked.reason : null, files: checked.kind === "conflict" ? detectedFiles(checked.files) : [], baseSha: "baseSha" in checked ? checked.baseSha : null };
}
