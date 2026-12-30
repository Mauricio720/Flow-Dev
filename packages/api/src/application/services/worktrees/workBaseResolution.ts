import type { BaseIntegrationDao, BaseIntegrationRecord, FinishBaseIntegration } from "../../database/dao/baseIntegrationDao";
import type { BaseIntegrator } from "../../worktrees/baseIntegrator";
import type { WorkCodeService } from "./workCodeService";
import type { BaseIntegrationLog } from "./baseIntegrationLog";
import type { WorkBaseScope, WorkBaseService, WorkIntegration } from "./workBaseService";
import { workBaseTarget, type WorkBaseTaskReader } from "./workBaseTarget";
import { readIntegrationReport } from "../review/integrationReport";
import { unrestoredFailure } from "./restoreFailure";

type CompleteInput = WorkBaseScope & { cycleId: string; folder: string; report: string };

export type WorkBaseResolutionDeps = { work: Pick<WorkBaseService, "integrate">; tasks: WorkBaseTaskReader; integrator: BaseIntegrator; integrations: BaseIntegrationDao; code: Pick<WorkCodeService, "current">; log: Pick<BaseIntegrationLog, "finished"> };

export class WorkBaseResolution {
  constructor(private readonly deps: WorkBaseResolutionDeps) {}

  begin(input: WorkBaseScope & { cycleId: string; round: number }): Promise<WorkIntegration> {
    return this.deps.work.integrate(input);
  }

  async complete(input: CompleteInput): Promise<{ kind: "ready"; codeTree: string | null } | { kind: "invalid"; reason: string }> {
    const record = await this.resolvingOf(input.cycleId);
    if (!record?.baseSha) return { kind: "invalid", reason: "A integração não está pronta para ser conferida." };
    const reference = await this.referenceOf(input, record);
    if (!reference) return { kind: "invalid", reason: "A pasta do trabalho não está disponível." };
    const report = readIntegrationReport({ files: reference.files, content: input.report });
    if (!report.ok) return { kind: "invalid", reason: report.reason };
    const result = await this.deps.integrator.complete(reference);
    if (result.kind === "invalid") return result;
    const stageFolder = input.folder ? `${input.folder}/regressao/` : "regressao/";
    await this.finish({ id: record.id, result: "resolved", files: report.files, extraFiles: result.extraFiles.filter((path) => !path.startsWith(stageFolder)) });
    return { kind: "ready", codeTree: await this.deps.code.current(input) };
  }

  async restore(input: WorkBaseScope & { cycleId: string; failure: string; operatorId: string }): Promise<boolean> {
    const record = await this.resolvingOf(input.cycleId);
    if (!record) return true;
    const reference = await this.referenceOf(input, record);
    const restored = Boolean(reference && await this.deps.integrator.restore(reference));
    await this.finish({ id: record.id, result: "failed", failure: restored ? input.failure : unrestoredFailure(input.failure, record.id) });
    return restored;
  }

  private async finish(changes: FinishBaseIntegration) {
    const finished = await this.deps.integrations.finish(changes);
    if (finished) this.deps.log.finished(finished);
  }

  private async resolvingOf(cycleId: string) {
    const records = await this.deps.integrations.listForCycle(cycleId);
    return records.find((record) => record.result === "resolving") ?? null;
  }

  private async referenceOf(scope: WorkBaseScope & { operatorId?: string }, record: BaseIntegrationRecord) {
    const task = await this.deps.tasks(scope);
    const target = task ? workBaseTarget(task, record.baseBranch) : null;
    return target ? { ...target, id: record.id, baseSha: record.baseSha ?? "", files: record.files.map((file) => file.path) } : null;
  }
}
