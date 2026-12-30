import type { BaseIntegrationDao, BaseIntegrationFile, BaseIntegrationMoment, BaseIntegrationRecord, FinishBaseIntegration } from "../../database/dao/baseIntegrationDao";
import type { BaseTarget } from "../../worktrees/baseIntegrator";
import type { BaseIntegrationLog } from "./baseIntegrationLog";

export type WorkBaseMoment = { taskId: string; moment: BaseIntegrationMoment; publicationId?: string; cycleId?: string; round?: number; startedAt?: Date };
export type CheckedOutcome = { result: Exclude<BaseIntegrationRecord["result"], "resolving">; failure: string | null; files: BaseIntegrationFile[]; baseSha: string | null };

type Detected = { baseSha: string | null; files?: BaseIntegrationFile[] };

export const detectedFiles = (paths: string[]): BaseIntegrationFile[] => paths.map((path) => ({ path, decision: null, reason: null }));

export class WorkBaseRecorder {
  constructor(private readonly integrations: BaseIntegrationDao, private readonly now: () => Date, private readonly log?: BaseIntegrationLog) {}

  open(input: WorkBaseMoment, target: BaseTarget, { baseSha, files = [] }: Detected) {
    return this.integrations.insert({ taskId: input.taskId, cycleId: input.cycleId ?? null, round: input.round ?? null, publicationId: input.publicationId ?? null, moment: input.moment, baseBranch: target.baseBranch, baseSha, result: "resolving", files, extraFiles: [], pullRequests: null, backupRef: null, mergedTree: null, failure: null, createdAt: input.startedAt ?? this.now() });
  }

  async finish(record: BaseIntegrationRecord, changes: Omit<FinishBaseIntegration, "id">) {
    const finished = await this.integrations.finish({ id: record.id, finishedAt: this.now(), ...changes });
    if (finished) this.log?.finished(finished);
    return finished ?? record;
  }

  async checked(input: WorkBaseMoment, target: BaseTarget, outcome: CheckedOutcome) {
    const inserted = await this.open(input, target, outcome);
    if (inserted === "already_resolving") return null;
    const finishedAt = this.now();
    const finished = await this.integrations.finish({ id: inserted.id, result: outcome.result, baseSha: outcome.baseSha, failure: outcome.failure, finishedAt }) ?? inserted;
    this.log?.checked(finished, finishedAt.getTime() - (input.startedAt ?? finishedAt).getTime());
    return finished;
  }
}
