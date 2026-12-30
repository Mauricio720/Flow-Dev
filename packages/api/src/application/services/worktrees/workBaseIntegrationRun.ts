import type { BaseIntegrationDao, BaseIntegrationRecord, ConflictingPullRequest } from "../../database/dao/baseIntegrationDao";
import type { AppliedIntegration, BaseBegin, BaseIntegrator, BaseTarget } from "../../worktrees/baseIntegrator";
import type { WorkCodeService } from "./workCodeService";
import type { BaseIntegrationLog } from "./baseIntegrationLog";
import { detectedFiles, type CheckedOutcome, type WorkBaseRecorder } from "./workBaseRecorder";
import type { WorkIntegration, WorkIntegrationInput } from "./workBaseService";

type Deps = { integrator: BaseIntegrator; integrations: BaseIntegrationDao; recorder: WorkBaseRecorder; code: Pick<WorkCodeService, "current">; log?: BaseIntegrationLog; input: WorkIntegrationInput & { startedAt: Date }; target: BaseTarget; pullRequests: ConflictingPullRequest[] | null | undefined };

export class WorkBaseIntegrationRun {
  constructor(private readonly deps: Deps) {}

  async report(outcome: CheckedOutcome) {
    const { input, target, recorder } = this.deps;
    const record = await recorder.checked({ ...input, moment: "regression" }, target, outcome);
    if (record) await this.attach(record);
    return this.ready();
  }

  async apply(baseSha: string, issueNumber: number): Promise<WorkIntegration> {
    const { input, target, recorder, integrator, integrations, log } = this.deps;
    const resolving = await recorder.open({ ...input, moment: "regression" }, target, { baseSha });
    if (resolving === "already_resolving") {
      const current = await integrations.openForTask(input.taskId);
      return current ? { kind: "refused", integration: current, reason: "Já existe uma integração em andamento." } : this.ready();
    }
    log?.started(resolving);
    await this.attach(resolving);
    const result = await integrator.begin({ ...target, id: resolving.id });
    return result.kind === "conflict" ? this.awaitResolution(resolving, result, issueNumber) : this.settle(resolving, result);
  }

  private async awaitResolution(resolving: BaseIntegrationRecord, result: AppliedIntegration & { files: string[] }, issueNumber: number): Promise<WorkIntegration> {
    const changes = { files: detectedFiles(result.files), ...appliedFields(result) };
    await this.deps.integrations.setFiles({ id: resolving.id, ...changes });
    return { kind: "conflict", integration: { ...resolving, ...changes, pullRequests: this.deps.pullRequests ?? null }, issueNumber };
  }

  private async settle(resolving: BaseIntegrationRecord, result: BaseBegin): Promise<WorkIntegration> {
    const { recorder } = this.deps;
    if (result.kind === "refused") {
      const integration = await recorder.finish(resolving, { result: "failed", failure: result.reason });
      return { kind: "refused", integration, reason: result.reason };
    }
    const kind = result.kind === "integrated" || result.kind === "unavailable" ? result.kind : "current";
    const applied = result.kind === "integrated" ? appliedFields(result) : "baseSha" in result ? { baseSha: result.baseSha } : {};
    await recorder.finish(resolving, { result: kind, failure: result.kind === "unavailable" ? result.reason : null, ...applied });
    return this.ready();
  }

  private async attach(record: BaseIntegrationRecord) {
    const { integrations, pullRequests } = this.deps;
    if (pullRequests !== undefined) await integrations.setPullRequests({ id: record.id, pullRequests });
  }

  private async ready(): Promise<WorkIntegration> {
    return { kind: "ready", codeTree: await this.deps.code.current(this.deps.input) };
  }
}

function appliedFields({ baseSha, backupRef, mergedTree }: AppliedIntegration) {
  return { baseSha, backupRef, mergedTree };
}
